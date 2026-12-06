'use strict';

/**
 * The business dictionary (docs/designs/office-ontology.md): the one writer's
 * rules, the hive route `ontology`, Michael's cards, the owner's decisions,
 * the read only copy, delivery beside the foundations, and F1 and F2.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const loadTs = require('./load-ts.cjs');

const electron = require.resolve('electron');
require.cache[electron] = { id: electron, filename: electron, loaded: true, exports: { Notification: class { show() {} static isSupported() { return false; } } } };

const O = loadTs('src/shared/ontology.ts');
const { Ontology, publishOntologyCopy } = loadTs('src/main/ontology.ts');
const { Foundations } = loadTs('src/main/foundations.ts');
const { HiveManager } = loadTs('src/main/hive.ts');
const F = loadTs('src/shared/foundations.ts');
const read = (p) => fs.readFileSync(path.resolve(__dirname, '..', p), 'utf8');

function tmp(t, name) {
  const dir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), name)));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

/** A writer on a temp office, with every side effect captured. */
function writer(t, over = {}) {
  const home = tmp(t, 'md-onto-');
  const told = [], published = [];
  let now = Date.parse('2026-12-06T10:00:00');
  let n = 0;
  const w = new Ontology({
    home: () => home,
    now: () => now,
    publish: (text, oldId) => { published.push({ text, oldId }); return `doc${++n}`; },
    nameOf: (id) => ({ ryan: 'Ryan', oscar: 'Oscar', god: 'Michael' }[id] ?? id),
    godId: () => 'god',
    ownerSaid: (id, to) => id === 'msg-owner' && to === 'ryan',
    tell: (to, subject, body) => told.push({ to, subject, body }),
    canTell: () => true,
    members: () => [],
    publishDelayMs: 60_000,
    ...over
  });
  return { w, home, told, published, advance: (ms) => { now += ms; } };
}

const term = (name, definition, extra = {}) => ({ op: 'add', kind: 'term', name, definition, need: 'quoting and billing work', quote: `we call them ${name}`, ref: 'card-1', ...extra });
/** Gate 4: a second, separate piece of work raises the draft to the owner. */
const twice = (w, from, payload) => { w.handle(from, payload); return w.handle(from, { ...payload, ref: `${payload.ref}-again`, quote: `${payload.quote} again` }); };
const approveAll = (w) => { for (const d of w.read().drafts) assert.deepEqual(w.decide(d.id, 'approve'), { ok: true }); };

test('a member drafts a term; nothing is approved until the owner decides; Michael raises one card', (t) => {
  // Value: protects=decisions 1 to 4; fails_when=a draft reaches the approved list or the agents' context without the owner, or Michael is not told; why_new=new feature; seam=none
  const { w, told } = writer(t);
  // Gate 4: one piece of work keeps a quiet draft, out of the owner's view.
  assert.match(w.handle('ryan', term('Retainer client', 'A customer billed a fixed monthly fee')), /Kept as a draft/);
  assert.equal(told.length, 0);
  assert.equal(w.view().drafts.length, 0, 'not the owner\'s yet');
  assert.match(w.handle('oscar', term('Retainer client', 'A customer billed a fixed monthly fee', { ref: 'thread-9', quote: 'retainer again' })), /Sent to the owner for approval/);
  assert.equal(w.read().approved.length, 0);
  assert.equal(w.context(), null, 'agents carry nothing while nothing is approved');
  assert.equal(told.length, 1);
  assert.match(told[0].body, /Needed for: quoting and billing work/);
  assert.equal(w.view().drafts.length, 1);
  assert.equal(told[0].to, 'god');
  assert.equal(told[0].subject, 'Business dictionary candidate');
  const id = w.read().drafts[0].id;
  assert.match(told[0].body, new RegExp(`"kind": "ontology", "ontology": "${id}"`));
  assert.match(told[0].body, /we call them Retainer client/, 'Michael sees the quote');
  assert.deepEqual(w.decide(id, 'approve'), { ok: true });
  const rec = w.read();
  assert.equal(rec.drafts.length, 0);
  assert.equal(rec.approved[0].name, 'Retainer client');
  assert.equal(rec.approved[0].evidence[0].source, 'member');
  assert.match(w.context(), /BUSINESS DICTIONARY/);
  assert.match(w.context(), /\*\*Retainer client\*\* \(other\)\. A customer billed a fixed monthly fee\./);
});

test('every item needs a quote and a ref; the owner source only from a real owner message to the sender', (t) => {
  // Value: protects=provenance and the owner-said check; fails_when=an item without its words is kept, or a member's claim of the owner's words counts; why_new=new feature; seam=ownerSaid stubbed
  const { w } = writer(t);
  assert.match(w.handle('ryan', { op: 'add', kind: 'term', name: 'Deal' }), /needs "quote"/);
  // Gate 2: no need, no proposal; the owner's own words are need enough.
  assert.match(w.handle('ryan', { op: 'add', kind: 'term', name: 'Deal', quote: 'q', ref: 'r' }), /name the need first/);
  assert.match(w.handle('ryan', { op: 'add', kind: 'term', name: 'Quote', definition: 'A priced offer', quote: 'q', ref: 'msg-owner' }), /Sent to the owner/, 'the owner\'s words skip the quiet wait');
  w.decide(w.read().drafts[0].id, 'reject');
  w.handle('ryan', term('Deal', 'A sale in progress', { ref: 'msg-owner' }));
  w.handle('oscar', term('Invoice', 'A bill we send', { ref: 'msg-owner' }));
  w.handle('god', term('Booking', 'A meeting in the calendar'));
  const by = Object.fromEntries(w.read().drafts.map((d) => [d.name, d.evidence[0].source]));
  assert.deepEqual(by, { Deal: 'owner', Invoice: 'member', Booking: 'michael' });
});

test('repeats refine one draft and never raise a second card; aliases match', (t) => {
  // Value: protects=card volume and dedupe; fails_when=the same word raises two drafts or two cards; why_new=new feature; seam=none
  const { w, told } = writer(t);
  w.handle('ryan', term('Retainer client', 'A customer billed monthly', { aliases: ['Monthly client'] }));
  assert.match(w.handle('oscar', term('monthly client', 'Pays a fixed fee each month')), /Added to the draft/);
  assert.equal(told.length, 0, 'the same piece of work twice is still one');
  assert.match(w.handle('ryan', { op: 'refine', target: 'Retainer client', definition: 'A customer billed a fixed monthly fee', quote: 'fixed fee', ref: 'm2' }), /now that more than one piece of work shows it/);
  const rec = w.read();
  assert.equal(rec.drafts.length, 1);
  assert.equal(rec.drafts[0].definition, 'A customer billed a fixed monthly fee', 'an explicit refine replaces the words');
  assert.equal(rec.drafts[0].evidence.length, 3);
  assert.equal(told.length, 1, 'one card only');
});

test('past three a day, candidates wait for one list the next day', (t) => {
  // Value: protects=open question 2; fails_when=a busy day floods Needs you, or held candidates are never raised; why_new=new feature; seam=clock stubbed
  const { w, told, advance } = writer(t);
  for (const n of ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo']) twice(w, 'ryan', term(n, `${n} thing`));
  assert.equal(told.length, 3);
  assert.equal(w.read().held.length, 2);
  w.tick();
  assert.equal(told.filter((m) => m.subject === 'Business dictionary candidates').length, 0, 'not the same day');
  advance(86_400_000);
  w.tick();
  const list = told.find((m) => m.subject === 'Business dictionary candidates');
  assert.ok(list);
  const ids = w.read().drafts.filter((d) => ['Delta', 'Echo'].includes(d.name)).map((d) => d.id);
  assert.match(list.body, new RegExp(`"ontology": \\["${ids[0]}","${ids[1]}"\\]`));
  assert.equal(w.read().held.length, 0);
  assert.deepEqual(O.ontologyAsk({ kind: 'ontology', ontology: ids }), ids);
  assert.deepEqual(O.ontologyAsk({ kind: 'ontology', ontology: 'x' }), ['x']);
  assert.equal(O.ontologyAsk({ kind: 'foundation', foundation: 'x' }), null);
});

test('a member\'s different words for an approved item become a change card; the approved item stays in force (B4)', (t) => {
  // Value: protects=owner precedence; fails_when=a member's later words replace what the owner approved; why_new=new feature; seam=none
  const { w, told } = writer(t);
  w.handle('ryan', term('Retainer client', 'A customer billed a fixed monthly fee'));
  approveAll(w);
  assert.match(w.handle('ryan', term('Retainer client', 'A customer billed a fixed monthly fee')), /Already in the business dictionary/);
  assert.match(w.handle('oscar', term('Retainer client', 'A customer on a yearly contract')), /Kept as a draft: a change to "Retainer client"/);
  assert.match(w.handle('oscar', term('Retainer client', 'A customer on a yearly contract', { ref: 'card-7' })), /Sent to the owner for approval/);
  const rec = w.read();
  assert.equal(rec.approved[0].definition, 'A customer billed a fixed monthly fee', 'still in force');
  const change = rec.drafts[0];
  assert.equal(change.op, 'change');
  assert.equal(change.conflict, true);
  assert.equal(told.at(-1).subject, 'Business dictionary change');
  assert.deepEqual(w.decide(change.id, 'approve'), { ok: true });
  const after = w.read();
  assert.equal(after.approved[0].definition, 'A customer on a yearly contract');
  assert.equal(after.approved[0].version, 2);
  assert.equal(after.history[0].definition, 'A customer billed a fixed monthly fee', 'the old words kept');
});

test('the owner edits, merges and rejects on the card; a turned down item returns only with someone else\'s evidence', (t) => {
  // Value: protects=decision 3 actions; fails_when=edits are lost, a merge leaves two terms, or a rejected item is raised again by the same member; why_new=new feature; seam=none
  const { w } = writer(t);
  w.handle('ryan', term('Client', 'Someone who buys from us'));
  approveAll(w);
  w.handle('ryan', term('Customer', 'A buyer'));
  w.handle('ryan', term('Lead', 'Maybe a buyer'));
  const [customer, lead] = w.read().drafts;
  const client = w.read().approved[0];
  assert.deepEqual(w.decide(customer.id, 'merge', undefined, client.id), { ok: true });
  assert.deepEqual(w.read().approved.map((a) => [a.name, a.aliases]), [['Client', ['Customer']]]);
  assert.deepEqual(w.decide(lead.id, 'reject', { why: 'Every business means the same by it.' }), { ok: true });
  assert.equal(w.read().rejected[0].why, 'Every business means the same by it.');
  assert.match(w.context(), /Turned down by the owner \(do not propose these or anything like them again\): Lead \(Every business means the same by it\)\./, 'the team learns from the reason');
  assert.match(w.handle('ryan', term('Lead', 'Maybe a buyer')), /turned "Lead" down/);
  assert.match(twice(w, 'oscar', term('Lead', 'Someone who asked about us')), /Sent to the owner/);
  const again = w.read().drafts[0];
  assert.deepEqual(w.decide(again.id, 'approve', { name: 'Prospect', definition: 'Someone who asked about us', aliases: ['Lead'] }), { ok: true });
  assert.ok(w.read().approved.some((a) => a.name === 'Prospect' && a.aliases[0] === 'Lead'));
  assert.deepEqual(w.decide('nope', 'approve'), { ok: false, error: 'gone' });
});

test('relationships join two approved terms; rules point at approved terms; retiring a term takes its relationships', (t) => {
  // Value: protects=phase 3; fails_when=a relationship joins an unapproved term, or a retired term leaves a dangling relationship; why_new=new feature; seam=none
  const { w } = writer(t);
  assert.match(w.handle('ryan', { op: 'add', kind: 'relation', subject: 'Project', verb: 'belongs to', object: 'Customer', need: 'who bills a project', quote: 'q', ref: 'r' }), /must be in the business dictionary first/);
  w.handle('ryan', term('Project', 'Work we do for a customer'));
  w.handle('ryan', term('Customer', 'Someone who buys'));
  approveAll(w);
  w.handle('ryan', { op: 'add', kind: 'relation', subject: 'project', verb: 'belongs to', object: 'Customer', many: false, need: 'who bills a project', quote: 'each project has one client', ref: 'r' });
  w.handle('ryan', { op: 'add', kind: 'rule', text: 'Quotes over 5,000 need the owner\'s sign off', appliesTo: ['Project'], need: 'sending quotes', quote: 'owner said so', ref: 'r' });
  approveAll(w);
  const doc = w.document();
  assert.match(doc, /## Relationships\n- Project belongs to one Customer\./);
  assert.match(doc, /## Rules\n- Quotes over 5,000 need the owner's sign off\./);
  const project = w.read().approved.find((a) => a.name === 'Project');
  w.ownerRetire(project.id);
  const rec = w.read();
  assert.ok(!rec.approved.some((a) => a.kind === 'relation'), 'the relationship went with it');
  assert.deepEqual(rec.approved.find((a) => a.kind === 'rule').appliesTo, []);
  assert.equal(rec.history.filter((h) => h.why === 'retired').length, 2);
});

test('a rule a foundation question asks for goes to Company foundations; a foundation term links, never copies the value (section 11)', (t) => {
  // Value: protects=one home for each fact; fails_when=a value is kept in both stores; why_new=new feature; seam=none
  const { w } = writer(t);
  assert.match(w.handle('ryan', { op: 'add', kind: 'rule', text: 'Net 30 for all clients', foundation: 'prices', need: 'invoicing', quote: 'q', ref: 'r' }), /belongs in Company foundations/);
  w.handle('oscar', term('Financial year', 'The 12 months our books and targets count in'));
  assert.equal(w.read().drafts[0].foundation, 'fiscal_year', 'linked by its name');
  approveAll(w);
  assert.match(w.document(), /Our value: Company foundations, "Financial year"\./);
});

test('the owner adds, edits and merges in Settings at once; the copy is published read only and replaces the old one', (t) => {
  // Value: protects=phase 2 and decision 4; fails_when=an owner edit needs a card, or two copies stay in company knowledge; why_new=new feature; seam=publish stubbed
  const { w, published } = writer(t);
  const a = w.ownerAdd('term', { name: 'Client', definition: 'Buys from us', type: 'customer' });
  const b = w.ownerAdd('term', { name: 'Customer' });
  assert.ok(a.ok && b.ok);
  assert.deepEqual(w.ownerAdd('term', { name: 'client' }), { ok: false, error: 'invalid' }, 'no second term of that name');
  assert.deepEqual(w.ownerEdit(a.id, { name: 'Client account' }), { ok: true });
  assert.deepEqual(w.ownerMerge(b.id, a.id), { ok: true });
  const rec = w.read();
  assert.deepEqual(rec.approved.map((x) => [x.name, x.aliases]), [['Client account', ['Customer']]]);
  assert.equal(rec.approved[0].evidence[0].source, 'owner');
  w.publishNow();
  assert.equal(published.length, 1);
  assert.equal(w.read().publishedId, 'doc1');
  w.publishNow();
  assert.equal(published.length, 1, 'unchanged text publishes once');
  const docs = [{ id: 'old', tags: ['ontology'] }, { id: 'mine', tags: ['x'] }];
  const removed = [];
  const id = publishOntologyCopy({ ingestText: () => ({ docId: 'new' }), list: () => [...docs, { id: 'new', tags: ['ontology'] }], remove: (x) => removed.push(x) }, 'text');
  assert.equal(id, 'new');
  assert.deepEqual(removed, ['old']);
  assert.equal(O.isOntologyDoc({ tags: ['ontology'] }), true);
  // Read only in Settings, and never counted as the owner's own documents.
  assert.match(read('src/main/knowledgeEdits.ts'), /isFoundationsDoc\(meta\) \|\| isOntologyDoc\(meta\)/);
  assert.equal(F.knowledgeNoticeDue(false, false, [{ tags: ['ontology'] }, { tags: ['foundations'] }]), false);
});

test('the first fill asks Michael once, with the four checks; nothing asks to define a foundation question\'s word (section 13)', (t) => {
  // Value: protects=open question 3 and the F2 removal; fails_when=Michael is asked every launch, or the app asks for generic words such as Opening hours; why_new=owner, 2026-12-06; seam=members stubbed
  const { w, told } = writer(t, { members: () => ['ryan', 'oscar'] });
  w.seed();
  w.seed();
  const fill = told.filter((m) => m.subject === 'Business dictionary: first fill');
  assert.equal(fill.length, 1);
  assert.match(fill[0].body, /Ryan, Oscar/);
  assert.match(fill[0].body, /four checks/);
  assert.equal(told.filter((m) => m.subject === 'Business dictionary: terms to define').length, 0);
  assert.doesNotMatch(read('src/main/ontology.ts'), /terms to define/);
  const blocked = writer(t, { canTell: () => false, members: () => ['ryan'] });
  blocked.w.seed();
  assert.equal(blocked.told.length, 0, 'waits for the hive');
});

test('F1: a member\'s learned foundations answer under an approved rule waits for Michael; the owner\'s and Michael\'s go in', (t) => {
  // Value: protects=F1; fails_when=a learned answer contradicting the owner's rules goes live, or a question with no rules is held; why_new=new feature; seam=rulesFor stubbed
  const home = tmp(t, 'md-onto-f1-');
  const office = path.join(home, 'Office');
  fs.mkdirSync(office, { recursive: true });
  const file = path.join(office, 'terms.txt');
  fs.writeFileSync(file, 'x');
  const told = [];
  const f = new Foundations({
    home: () => home, nameOf: (id) => id, godId: () => 'god', jobs: () => ['sales'],
    ownerSaid: () => false, inOffice: (p) => p.startsWith(office), tell: (to, subject, body) => told.push({ to, subject, body }),
    publishDelayMs: 60_000,
    rulesFor: (id) => (id === 'prices' ? ['Quotes over 5,000 need the owner\'s sign off'] : [])
  });
  assert.match(f.handle('ryan', { question: 'prices', answer: 'Net 30, quotes up to 10,000 without sign off', source: { file } }), /check against the business dictionary/);
  assert.equal(f.read().answers.prices, undefined, 'not live');
  assert.equal(told.at(-1).subject, 'Foundation answer to check against the business dictionary');
  assert.match(told.at(-1).body, /Quotes over 5,000/);
  assert.match(f.handle('god', { question: 'prices', answer: 'Net 30', source: { confirmed: 'fits the rule' } }), /Saved/);
  assert.equal(f.read().answers.prices.text, 'Net 30');
  assert.match(f.handle('ryan', { question: 'voice', answer: 'Warm and plain', source: { file } }), /Saved/, 'no rules, no hold');
});

test('rulesFor finds the rules on a foundation question\'s term', (t) => {
  // Value: protects=the F1 link; fails_when=rules on the term are missed; why_new=new feature; seam=none
  const { w } = writer(t);
  const fy = w.ownerAdd('term', { name: 'Pricing rule', definition: 'How we set prices' });
  w.ownerAdd('rule', { text: 'Never discount more than 10 percent', appliesTo: ['Pricing rule'] });
  w.ownerAdd('rule', { text: 'Unrelated' });
  assert.ok(fy.ok);
  assert.deepEqual(w.rulesFor('prices'), ['Never discount more than 10 percent']);
  assert.deepEqual(w.rulesFor('voice'), []);
});

test('a long dictionary rides as names and the copy\'s id, not the whole copy', (t) => {
  // Value: protects=the context budget (section 11); fails_when=a large dictionary floods every turn; why_new=new feature; seam=none
  const { w } = writer(t);
  for (let i = 0; i < 40; i++) w.ownerAdd('term', { name: `Term ${i}`, definition: 'x'.repeat(200) });
  w.publishNow();
  const ctx = w.context();
  assert.ok(ctx.length < O.CONTEXT_MAX);
  assert.match(ctx, /Terms: Term 0, Term 1/);
  assert.match(ctx, /get doc1/);
});

test('a broken file is kept beside it and reads as empty', (t) => {
  // Value: protects=the owner's approved items on a bad write; fails_when=a broken file throws or is lost; why_new=new feature; seam=none
  const { w, home } = writer(t);
  fs.mkdirSync(path.join(home, 'private'), { recursive: true });
  fs.writeFileSync(path.join(home, 'private', 'ontology.json'), '{not json');
  assert.deepEqual(w.read().approved, []);
  assert.ok(fs.readdirSync(path.join(home, 'private')).some((n) => n.startsWith('ontology.json.broken-')));
});

test('the hive route hands a candidate to the writer as the sender, replies, never mails, and drops plain replies', async (t) => {
  // Value: protects=the route; fails_when=a candidate is mailed to Michael, Research reaches the writer, or a plain reply bounces; why_new=new feature; seam=none
  const home = tmp(t, 'md-onto-hive-');
  const hive = new HiveManager(() => home);
  await hive.ensureAgent({ id: 'god', name: 'Michael', provider: 'claude', cwd: home, isGod: true });
  await hive.ensureAgent({ id: 'ryan', name: 'Ryan', provider: 'claude', cwd: home });
  const outbox = (id) => path.join(home, 'hive', 'agents', id, 'outbox');
  const drop = (id, msg) => fs.writeFileSync(path.join(outbox(id), `m-${Date.now()}-${Math.random()}.json`), JSON.stringify(msg));
  const calls = [];
  hive.onOntology((actor, payload) => { calls.push({ actor, payload }); return 'Sent.'; });
  drop('ryan', { to: 'ontology', from: 'god', act: 'inform', subject: 'o', body: '', ontology: { op: 'add', kind: 'term', name: 'Deal' } });
  hive.routeOnce();
  assert.deepEqual(calls, [{ actor: 'ryan', payload: { op: 'add', kind: 'term', name: 'Deal' } }]);
  assert.equal(hive.inbox('ryan')[0].from, 'ontology');
  assert.equal(hive.inbox('ryan')[0].body, 'Sent.');
  assert.equal(hive.inbox('god').length, 0, 'never mail');
  drop('ryan', { to: 'ontology', act: 'inform', subject: 'Thanks', body: 'ok' });
  hive.routeOnce();
  assert.equal(hive.inbox('ryan').length, 1, 'no bounce');
  assert.equal(hive.inbox('god').length, 0);
  const src = read('src/main/hive.ts');
  assert.match(src, /msg\.to === 'ontology' && ontology !== undefined && this\.ontologyHandler && !research/);
  assert.match(src, /PRIVACY_CHECK_SENDER\]\.includes\(to\) \|\| to === 'ontology'/, 'Research\'s message to it is dropped');
});

test('instructions: members propose with a quote and ref and follow the approved copy; Michael raises the card the app describes', () => {
  // Value: protects=B1 to B4 in the prompts; fails_when=an instruction is lost; why_new=new feature; seam=none
  const src = read('src/main/hive.ts');
  assert.match(src, /Business dictionary: the app gives you the owner's approved business dictionary/);
  assert.match(src, /Every message needs "quote", "ref" and "need"/);
  assert.match(src, /check four things in order and propose only when all pass/);
  assert.match(src, /"Opening hours" does not belong \(its content is a value, and its meaning is the same everywhere\)/);
  assert.match(src, /apply the same four checks team members do/);
  assert.match(src, /is a value and goes to "foundations", never here/);
  assert.match(src, /'## Business dictionary'/);
  assert.match(src, /never replace it: the app makes a change card/);
  assert.match(src, /Approved rules guide the work; they block nothing by themselves/);
  // Delivered beside the foundations, through the same hook.
  const index = read('src/main/index.ts');
  assert.match(index, /dictionary = ontology\.context\(\)/);
  assert.match(index, /hive\.onOntology\(\(actor, payload\) => ontology\.handle\(actor, payload\)\)/);
  assert.match(read('src/main/factoryReset.ts'), /'ontology\.json'/);
  assert.match(read('src/main/homeFolder.ts'), /'ontology\.json'/);
});

test('every live foundation question with a term maps to a dictionary word', () => {
  // Value: protects=F2's mapping; fails_when=a new question ships without its term; why_new=new feature; seam=none
  for (const id of Object.keys(F.FOUNDATION_QUESTIONS)) {
    if (F.questionOf(id).retired) continue;
    assert.ok(F.termOf(id), `${id} names its term`);
  }
});
