'use strict';

/**
 * app:openExternal (src/main/openExternal.ts): only Settings panes, http(s) and
 * mailto open, and a refusal from the system answers {ok:false} so a button can
 * show the address instead (docs/designs/whatsapp-setup-review.md, OV-4).
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const loadTs = require('./load-ts.cjs');

const { openExternalGuarded } = loadTs('src/main/openExternal.ts');

test('allowed schemes open; others are blocked; a system refusal answers ok:false', async (t) => {
  // Value: protects=no unhandled rejection and no scheme widening; fails_when=the catch is lost or the guard loosened; why_new=the handler had no test; seam=the opener is injected; no_claim=the OS opening a browser
  t.mock.method(console, 'error', () => {});
  const opened = [];
  const ok = async (u) => { opened.push(u); };
  for (const u of ['https://bird.com/dashboard/', 'http://example.com', 'mailto:a@b.co', 'x-apple.systempreferences:com.apple.preference.security', 'ms-settings:privacy']) {
    assert.deepEqual(await openExternalGuarded(u, ok), { ok: true }, u);
  }
  assert.equal(opened.length, 5);
  for (const u of ['file:///etc/passwd', 'javascript:alert(1)', 'whatsapp://send?phone=1', '', 42, undefined]) {
    assert.deepEqual(await openExternalGuarded(u, ok), { ok: false, error: 'blocked url' }, String(u));
  }
  assert.equal(opened.length, 5, 'nothing blocked was opened');
  assert.deepEqual(await openExternalGuarded('https://bird.com/dashboard/', async () => { throw new Error('no handler'); }), { ok: false, error: 'open failed' });
});

test('the IPC handler goes through the guard', () => {
  // Value: protects=the handler cannot drift from the tested guard; fails_when=index.ts opens a link directly again; why_new=extraction; seam=none; no_claim=none beyond protects
  const index = fs.readFileSync(path.resolve(__dirname, '..', 'src/main/index.ts'), 'utf8');
  assert.match(index, /ipcMain\.handle\('app:openExternal', \(_evt, url: unknown\) => openExternalGuarded\(url, \(u\) => shell\.openExternal\(u\)\)\);/);
});
