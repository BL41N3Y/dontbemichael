'use strict';

/**
 * WhatsApp suggestion cards (docs/designs/whatsapp-channel.md), kept in the
 * same proposals file as email: one waiting per chat, Send (sending, then
 * sent from the office or back on the card with why), Copy to WhatsApp
 * (handed, then sent when the owner's reply shows up), Ask for changes and
 * Not now, and the owner answering from the phone without the card. Email
 * cards are untouched.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const loadTs = require('./load-ts.cjs');

const { MailApprovals } = loadTs('src/main/mailApprovals.ts');
const { proposalSendProblem, whatsappMessage, whatsappMemoryLine, isWhatsApp } = loadTs('src/shared/mailProposals.ts');

const DANA = '+15551112222';

function store(t, start = 1000) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'md-wa-prop-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  let now = start;
  const out = { msgs: [], memory: [], toasts: [], decisions: [] };
  const s = new MailApprovals({
    path: path.join(dir, 'p.json'),
    send: (m) => { out.msgs.push(m); return true; },
    remember: (agentId, line) => out.memory.push({ agentId, line }),
    toast: (b) => out.toasts.push(b),
    agentName: (id) => (id === 'ana' ? 'Ana' : id),
    godId: () => 'god',
    changed: () => {},
    onDecision: (agentId, d) => out.decisions.push(d),
    now: () => now
  });
  return { s, out, tick: (ms) => { now += ms; } };
}

const suggest = (s, text = 'See you at 3', extra = {}) => s.fileWhatsApp({ agentId: 'ana', contact: DANA, name: 'Dana', text, why: 'She asked for a time', lastInboundAt: 900, ...extra });

test('a suggestion is a WhatsApp card on Needs you, one per chat', (t) => {
  const { s, out, tick } = store(t);
  const a = suggest(s);
  assert.equal(isWhatsApp(a), true);
  assert.deepEqual([a.mailbox, a.to, a.subject, a.body, a.state], ['whatsapp', DANA, '', 'See you at 3', 'waiting']);
  assert.deepEqual(a.contact, { key: DANA, phone: DANA, name: 'Dana' });
  assert.match(out.toasts[0], /^Ana has a WhatsApp reply for you in ASK ME\.$/);
  tick(10);
  const b = suggest(s, 'See you at 4');
  assert.equal(b.replaces, a.id);
  assert.deepEqual(s.waiting().map((p) => p.id), [b.id]);
  const bsuid = s.fileWhatsApp({ agentId: 'ana', contact: 'bsuid:US.9', name: null, text: 'hi', lastInboundAt: null });
  assert.deepEqual(bsuid.contact, { key: 'bsuid:US.9' });
});

test('Send: sending, then sent from the office; the member hears and learns the edits', (t) => {
  const { s, out } = store(t);
  const p = suggest(s);
  const taken = s.takeWhatsApp(p.id, 'send', 'See you at 3pm sharp');
  assert.equal(taken.ok, true);
  assert.equal(s.get(p.id).state, 'sending');
  assert.equal(s.waiting().length, 0);
  assert.deepEqual(s.takeWhatsApp(p.id, 'send', 'again'), { ok: false, error: 'already decided' });
  s.whatsappSent(p.id, 'wam_1');
  const done = s.get(p.id);
  assert.deepEqual([done.state, done.sentVia, done.messageId], ['sent', 'office', 'wam_1']);
  const m = out.msgs.at(-1);
  assert.deepEqual([m.to, m.from, m.act, m.subject], ['ana', 'whatsapp', 'inform', 'WhatsApp reply sent']);
  assert.match(m.body, /from the office, with changes/);
  assert.match(m.body, /\+ See you at 3pm sharp/);
  assert.match(out.memory[0].line, /sending your WhatsApp reply in a chat \(…2222\) after editing it/);
  assert.doesNotMatch(out.memory[0].line, /5551112222|Dana/, 'memory names the chat by its last 4 digits only');
  assert.deepEqual(out.decisions, ['approve-edited']);
});

test('a refused send goes back on the card with why, keeping the owner\'s text', (t) => {
  const { s, out } = store(t);
  const p = suggest(s);
  s.takeWhatsApp(p.id, 'send', 'Edited text');
  s.whatsappSendFailed(p.id, 'Add balance in Bird to send from the office.');
  const back = s.get(p.id);
  assert.equal(back.state, 'waiting');
  assert.equal(back.sendError, 'Add balance in Bird to send from the office.');
  assert.equal(back.approved.body, 'Edited text');
  assert.equal(out.msgs.length, 0, 'the member hears nothing yet');
  // Copy after a failed send uses the owner's text and clears the error.
  const copy = s.takeWhatsApp(p.id, 'copy');
  assert.equal(copy.ok, true);
  assert.equal(copy.proposal.approved.body, 'Edited text');
  assert.equal(copy.proposal.sendError, undefined);
  assert.deepEqual(s.takeWhatsApp(suggest(s, 'x').id, 'send', '   '), { ok: false, error: 'text needed' });
});

test('Copy to WhatsApp: handed, then sent from the phone when the owner\'s reply shows up', (t) => {
  const { s, out, tick } = store(t);
  const p = suggest(s);
  s.takeWhatsApp(p.id, 'copy');
  assert.equal(s.get(p.id).state, 'handed');
  assert.equal(s.waiting().length, 0);
  assert.equal(s.whatsappEcho(DANA, 500), 0, 'an echo older than the card does not close it');
  tick(60_000);
  assert.equal(s.whatsappEcho('+15559990000', 61_000), 0, 'another chat does not');
  assert.equal(s.whatsappEcho(DANA, 61_000), 1);
  const done = s.get(p.id);
  assert.deepEqual([done.state, done.sentVia, done.sentAt], ['sent', 'phone', 61_000]);
  assert.match(out.msgs.at(-1).body, /from the phone/);
  assert.equal(s.whatsappEcho(DANA, 62_000), 0, 'only once');
});

test('the owner answering from the phone closes a waiting card without sending it', (t) => {
  const { s, out } = store(t);
  const p = suggest(s);
  assert.equal(s.whatsappEcho(DANA, 2000), 1);
  assert.equal(s.get(p.id).state, 'sent');
  assert.equal(s.get(p.id).sentVia, 'phone');
  assert.equal(out.msgs.at(-1).subject, 'WhatsApp answered from the phone');
  assert.equal(out.memory.length, 0, 'nothing to learn');
});

test('Ask for changes and Not now go through decide; Approve is refused for WhatsApp', (t) => {
  const { s, out } = store(t);
  const p = suggest(s);
  assert.deepEqual(s.decide(p.id, 'approve', {}, ''), { ok: false, error: 'use send or copy' });
  assert.deepEqual(s.decide(p.id, 'changes', {}, ''), { ok: false, error: 'note needed' });
  assert.deepEqual(s.decide(p.id, 'changes', { body: 'See you at 3, Dana' }, 'Use her name'), { ok: true });
  assert.equal(s.get(p.id).state, 'changes');
  const m = out.msgs.at(-1);
  assert.deepEqual([m.act, m.subject, m.from], ['request', 'Changes asked', 'whatsapp']);
  assert.match(m.body, /Use her name/);
  assert.match(m.body, /See you at 3, Dana/);
  assert.match(m.body, /suggest_reply/);
  const q = suggest(s, 'Other');
  assert.deepEqual(s.decide(q.id, 'decline', {}, 'Personal chat'), { ok: true });
  assert.equal(s.get(q.id).state, 'declined');
  assert.match(out.msgs.at(-1).body, /chose not to send.*Personal chat/);
});

test('removing WhatsApp withdraws waiting cards, per member or all, and never one being sent', (t) => {
  const { s, out } = store(t);
  const a = suggest(s);
  const b = s.fileWhatsApp({ agentId: 'bo', contact: '+15553334444', name: null, text: 'hi', lastInboundAt: 900 });
  const c = s.fileWhatsApp({ agentId: 'ana', contact: '+15556667777', name: null, text: 'yo', lastInboundAt: 900 });
  s.takeWhatsApp(c.id, 'send');
  assert.equal(s.cancelWhatsApp('The owner turned your WhatsApp off.', 'bo'), 1);
  assert.equal(s.get(b.id).state, 'cancelled');
  assert.equal(s.get(a.id).state, 'waiting');
  assert.equal(s.cancelWhatsApp('The owner removed WhatsApp in Settings.'), 1);
  assert.equal(s.get(a.id).state, 'cancelled');
  assert.equal(s.get(c.id).state, 'sending');
  assert.match(out.msgs.find((m) => m.to === 'bo').body, /turned your WhatsApp off/);
});

test('a WhatsApp card is never an email the member can send', (t) => {
  const { s } = store(t);
  const p = suggest(s);
  assert.match(proposalSendProblem(p, 'ana', 'whatsapp'), /No proposal of yours/);
});

test('email cards are untouched by the WhatsApp paths', (t) => {
  const { s } = store(t);
  const e = s.file({ agentId: 'ana', mailbox: 'ceo', to: 'dana@client.com', subject: 'Hi', body: 'Hello' });
  assert.deepEqual(s.takeWhatsApp(e.id, 'send'), { ok: false, error: 'not found' });
  assert.equal(s.whatsappEcho('dana@client.com', 99_999), 0);
  assert.equal(s.cancelWhatsApp('x'), 0);
  assert.deepEqual(s.decide(e.id, 'approve', {}, ''), { ok: true });
  assert.equal(s.get(e.id).state, 'approved');
});

test('the member\'s messages and memory lines have no dashes', () => {
  const p = { contact: { key: DANA, name: 'Dana' } };
  for (const o of ['sent-office', 'sent-phone', 'answered-phone', 'changes', 'decline']) {
    const m = whatsappMessage(p, o, '', 'note', 'edited');
    assert.doesNotMatch(`${m.subject} ${m.body}`, /[–—]| - /, o);
  }
  for (const o of ['sent', 'changes', 'decline']) assert.doesNotMatch(whatsappMemoryLine(p, o, '', 'n', '2026-12-05'), /[–—]/);
});
