'use strict';

/**
 * 2026-10-02: Ryan's profile said he "Uses your website, Mailchimp, Instagram /
 * Facebook". That was his pack card's suggested connections, which no agent is
 * ever given. The "Uses" row now lists only what the Access tab grants, by the
 * same rules the mail tools, the spawn and the hook apply (src/shared/agentAccess.ts).
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const loadTs = require('./load-ts.cjs');

const { agentAccessSummary } = loadTs('src/shared/agentAccess.ts');

const list = [
  { key: 'Canva', url: 'u1', status: 'connected' },
  { key: 'Gmail', url: 'u2', status: 'connected' },
  { key: 'Intuit QuickBooks', url: 'u3', status: 'connected' }
];
const mailbox = { id: 'hello', address: 'hello@example.com', provider: 'other', imap: {}, smtp: {} };

test('a marketing hire with nothing granted uses nothing, whatever its card suggests', () => {
  // Value: protects=the profile never claims a tool the agent cannot reach; fails_when=the row falls back to the card's connections or counts a connector the agent was not given; why_new=the row read the pack card before; seam=none
  const cfg = { claudeConnectors: { list }, connectorsOn: { Canva: true, Gmail: true }, quickbooksClaude: true, mailboxes: [mailbox], agentCapabilities: {} };
  assert.deepEqual(agentAccessSummary(cfg, 'ryan', false), []);
});

test('only real grants count: the mailbox still in Settings, connectors on and given, QuickBooks with its level', () => {
  // Value: protects=each "Uses" entry matches what the agent can actually call; fails_when=a granted connector the owner turned off still shows, a removed mailbox shows, or QuickBooks loses its level or role default; why_new=new summary; seam=none
  const cfg = {
    claudeConnectors: { list },
    connectorsOn: { Canva: true, Gmail: false },
    quickbooksClaude: true,
    mailboxes: [mailbox],
    agentCapabilities: {
      ryan: { email: { enabled: true, mailboxes: ['hello'], send: false }, connectors: ['Canva', 'Gmail'] },
      gone: { email: { enabled: true, mailboxes: ['removed'], send: true } },
      oscar: {}
    }
  };
  assert.deepEqual(agentAccessSummary(cfg, 'ryan', false), [
    { kind: 'mailbox', address: 'hello@example.com', sending: 'draft' },
    { kind: 'connector', key: 'Canva' }
  ], 'Gmail is granted but turned off in Settings, so it does not count');
  assert.deepEqual(agentAccessSummary(cfg, 'gone', false), [], 'a mailbox removed in Settings is not usable');
  assert.deepEqual(agentAccessSummary(cfg, 'oscar', true), [{ kind: 'quickbooks', changes: false }], 'the books role default is Read only');
  assert.deepEqual(agentAccessSummary({ ...cfg, quickbooksClaude: false }, 'oscar', true), [], 'QuickBooks off for the office');
});

test('the profile reads real grants, not the pack card\'s suggested connections', () => {
  // Value: protects=the Ryan report stays fixed; fails_when=ProfileTab goes back to card.connections; why_new=the summary test cannot see which source the row uses; seam=none
  const src = fs.readFileSync(path.resolve(__dirname, '..', 'src/renderer/src/components/ProfileTab.tsx'), 'utf8');
  assert.doesNotMatch(src, /card\?\.connections/);
  assert.match(src, /agentAccessSummary\(config, agent\.id, booksDefault === true\)/);
});

test('the profile has no "First job": template text, never a real job or whether it ran (owner, 2026-10-02)', () => {
  // Value: protects=the profile states only true, current facts; fails_when=the card's firstAction comes back as a fact; why_new=nothing checked the row; seam=none
  const src = fs.readFileSync(path.resolve(__dirname, '..', 'src/renderer/src/components/ProfileTab.tsx'), 'utf8');
  assert.doesNotMatch(src, /firstAction|profile\.firstJob/);
});

test('WhatsApp shows on its holder\'s profile only while it is connected and in a build with WhatsApp', () => {
  // Value: protects=the owner can see who checks WhatsApp from the member's side, as with a mailbox; fails_when=a member without "Can check WhatsApp" is listed, the holder shows after WhatsApp is removed, or the build switch is ignored; why_new=WhatsApp had no place in the summary; seam=none
  const cfg = { whatsapp: { id: 'wa' }, agentCapabilities: { ana: { whatsapp: { enabled: true } }, bo: { whatsapp: { enabled: false } } } };
  assert.deepEqual(agentAccessSummary(cfg, 'ana', false, undefined, true), [{ kind: 'whatsapp' }]);
  assert.deepEqual(agentAccessSummary(cfg, 'bo', false, undefined, true), []);
  assert.deepEqual(agentAccessSummary({ ...cfg, whatsapp: undefined }, 'ana', false, undefined, true), [], 'removed in Settings');
  assert.deepEqual(agentAccessSummary(cfg, 'ana', false, undefined, false), [], 'build without WhatsApp');
  // Michael's roster names the holder too (ship review, outside voice).
  const { accessLine } = loadTs('src/shared/agentAccess.ts');
  assert.match(accessLine([{ kind: 'whatsapp' }]), /^WhatsApp, reads chats and suggests replies \(Settings, Connections, WhatsApp/);
});

test('the office floor gives each holder one spot: mailbox, then a phone stand for WhatsApp, one tag (owner, 2026-12-06)', () => {
  // Value: protects=email and messaging look different and one person's channels never scatter into separate tags; fails_when=WhatsApp is drawn as a mailbox again, gets its own spot while its holder has a mailbox, or takes a brand colour; why_new=docs/designs/floor-channel-posts.md replaced the a1b16819 post; seam=none
  const L = loadTs('src/renderer/src/scene/studio/layout.ts');
  const spots = L.channelSpots([
    { id: 'ceo', kind: 'mail', ownerId: 'pam' },
    { id: 'support', kind: 'mail', ownerId: 'kelly' },
    { id: 'billing', kind: 'mail' },
    { id: 'wa', kind: 'chat', ownerId: 'kelly' }
  ]);
  assert.deepEqual(spots.map((s) => s.items.map((i) => i.channel.id)), [['ceo'], ['support', 'wa'], ['billing']], 'WhatsApp stands beside its holder\'s mailbox');
  assert.ok(Math.abs(spots[1].items[1].gx - spots[1].items[0].gx - L.PAIR_GAP) < 1e-9);
  assert.equal(spots[1].gx, spots[1].items[0].gx, 'the tag sits under the spot\'s first object');
  assert.ok(Math.abs(spots[2].items[0].gx - spots[1].items[1].gx - (spots[1].items[0].gx - spots[0].items[0].gx)) < 1e-9, 'a shared spot leaves the same gap after it as a single one (owner, 2026-12-06)');
  const alone = L.channelSpots([{ id: 'ceo', kind: 'mail', ownerId: 'pam' }, { id: 'wa', kind: 'chat', ownerId: 'nick' }, { id: 'x', kind: 'chat' }]);
  assert.deepEqual(alone.map((s) => s.items.length), [1, 1, 1], 'a holder without a mailbox, or nobody, gets a spot of its own after the mailboxes');

  const root = path.resolve(__dirname, '..', 'src/renderer/src/scene/studio');
  const stage = fs.readFileSync(path.join(root, 'StudioStage.tsx'), 'utf8');
  const art = fs.readFileSync(path.join(root, 'StudioArt.tsx'), 'utf8');
  const life = fs.readFileSync(path.join(root, 'life.tsx'), 'utf8');
  assert.match(stage, /m\.kind === 'chat'\n\s*\? <PhoneStand/);
  assert.match(stage, /<ChannelTag key=\{posts\[0\]\.id\}/);
  assert.match(life, /p\.kind === kind && p\.ownerId === agentId/, 'WhatsApp activity never lands on the mailbox');
  assert.match(life, /kind === 'chat' \? \(/, 'a chat travels as a speech bubble');
  assert.doesNotMatch(stage + art + life, /#25D366|#128C7E|wa-green/i, 'no WhatsApp green (9.24)');
});
