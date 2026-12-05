'use strict';

/**
 * What the office has seen of WhatsApp, in harness.db
 * (docs/designs/whatsapp-channel.md): ids and who and when, never text; the
 * poll cursor; per office rows that a reset of one business erases.
 * better-sqlite3 is built for Electron, so this file reruns itself under
 * Electron's own Node (ELECTRON_RUN_AS_NODE) and skips where no Electron
 * binary is installed.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

if (!process.env.WA_SEEN_UNDER_ELECTRON) {
  let bin = null;
  try { bin = require('electron'); } catch { bin = null; }
  const ok = typeof bin === 'string' && fs.existsSync(bin);
  test('the WhatsApp seen record in harness.db (run under Electron\'s Node)', { skip: ok ? false : 'no Electron binary' }, () => {
    const env = { ...process.env, ELECTRON_RUN_AS_NODE: '1', WA_SEEN_UNDER_ELECTRON: '1' };
    delete env.NODE_TEST_CONTEXT;
    const r = spawnSync(bin, ['--test', __filename], { env, encoding: 'utf8', timeout: 300_000 });
    assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  });
  return;
}

const loadTs = require('./load-ts.cjs');
const electron = require.resolve('electron');
require.cache[electron] = {
  id: electron, filename: electron, loaded: true,
  exports: { app: { getPath: () => os.tmpdir() }, Notification: class { show() {} static isSupported() { return false; } } }
};
const { PersistStore, OFFICE_TABLES } = loadTs('src/main/db.ts');
const { WhatsAppSeenStore } = loadTs('src/main/whatsapp.ts');

const DANA = '+15551112222';
const LEE = '+15553334444';

function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'md-wa-seen-'));
  const persist = new PersistStore(path.join(dir, 'harness.db'));
  persist.open();
  t.after(() => { persist.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  let office = 'office-1';
  const store = new WhatsAppSeenStore(() => persist.database(), () => office, () => 1000);
  return { persist, store, setOffice: (o) => { office = o; } };
}

const row = (id, contact, direction, createdAt, name = null) => ({ id, contact, name, direction, origin: null, createdAt });

test('record keeps each id once and answers with only the new ones', (t) => {
  const { store } = setup(t);
  assert.deepEqual(store.record([row('a', DANA, 'inbound', 1)]).map((r) => r.id), ['a']);
  assert.deepEqual(store.record([row('a', DANA, 'inbound', 1), row('b', DANA, 'inbound', 2)]).map((r) => r.id), ['b']);
});

test('chats sum what waits per contact, newest first, with the latest name', (t) => {
  const { store } = setup(t);
  store.record([
    row('a', DANA, 'inbound', 10, 'Dana'), row('b', DANA, 'inbound', 30, 'Dana S'),
    row('c', LEE, 'outbound', 40), row('d', DANA, 'outbound', 20)
  ]);
  assert.deepEqual(store.chats(10), [
    { contact: LEE, name: null, lastAt: 40, lastInboundAt: null, waiting: 0 },
    { contact: DANA, name: 'Dana S', lastAt: 30, lastInboundAt: 30, waiting: 2 }
  ]);
  assert.equal(store.markHandled(DANA), 2);
  assert.equal(store.chat(DANA).waiting, 0);
  assert.equal(store.chat('+15550009999'), null);
});

test('the cursor is kept per office', (t) => {
  const { store, setOffice } = setup(t);
  assert.equal(store.cursor(), null);
  store.setCursor('r1');
  store.setCursor('r2');
  assert.equal(store.cursor(), 'r2');
  setOffice('office-2');
  assert.equal(store.cursor(), null);
});

test('forget drops the office\'s rows and cursor', (t) => {
  const { store } = setup(t);
  store.record([row('a', DANA, 'inbound', 1)]);
  store.setCursor('r1');
  store.forget();
  assert.deepEqual(store.chats(10), []);
  assert.equal(store.cursor(), null);
});

test('a reset of one business erases its rows only', (t) => {
  const { persist, store, setOffice } = setup(t);
  assert.ok(OFFICE_TABLES.includes('whatsapp_seen'));
  assert.ok(OFFICE_TABLES.includes('whatsapp_state'));
  store.record([row('a', DANA, 'inbound', 1)]);
  store.setCursor('r1');
  setOffice('office-2');
  store.record([row('b', LEE, 'inbound', 2)]);
  assert.equal(persist.eraseOffice('office-1'), true);
  assert.equal(store.chats(10).length, 1);
  setOffice('office-1');
  assert.deepEqual(store.chats(10), []);
  assert.equal(store.cursor(), null);
});
