'use strict';

// Files the owner attaches to an Ask me answer reach the member who asked
// (owner, 2026-12-07): statements attached from Dropbox never reached Pam,
// because a member reads only its own folders. The app copies each file into
// the member's "From the owner" folder and the answer names the copies.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const loadTs = require('./load-ts.cjs');

const { OWNER_FILES_FOLDER, copyOwnerFiles } = loadTs('src/main/attachmentSave.ts');
const ROOT = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

function tempFolder(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'md-owner-files-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return fs.realpathSync(dir);
}

test('owner files from anywhere land in the member folder, named and not executable', (t) => {
  // Value: protects=an attached file outside the office reaches the member; fails_when=the answer keeps the Dropbox path or the copy loses its ending; why_new=owner 2026-12-07; seam=none
  const dropbox = path.join(tempFolder(t), 'Dropbox', 'Finance');
  fs.mkdirSync(dropbox, { recursive: true });
  const member = path.join(tempFolder(t), 'Pam');
  fs.mkdirSync(member);
  fs.writeFileSync(path.join(dropbox, 'Amex 1001 Jan.pdf'), '%PDF-1.7 jan');
  fs.writeFileSync(path.join(dropbox, 'notes.md'), '# notes');
  fs.writeFileSync(path.join(dropbox, 'README'), 'no ending');
  const got = copyOwnerFiles({
    folder: member,
    files: ['Amex 1001 Jan.pdf', 'notes.md', 'README'].map((name) => ({ path: path.join(dropbox, name), name })),
    refused: () => false
  });
  assert.deepEqual(got.failed, []);
  const dir = path.join(member, OWNER_FILES_FOLDER);
  assert.deepEqual(got.files.map((f) => f.path), [path.join(dir, 'Amex 1001 Jan.pdf'), path.join(dir, 'notes.md'), path.join(dir, 'README')]);
  assert.equal(fs.readFileSync(got.files[0].path, 'utf8'), '%PDF-1.7 jan');
  assert.equal(fs.statSync(got.files[0].path).mode & 0o111, 0);
  // The same file again: the first copy, no duplicate.
  const again = copyOwnerFiles({ folder: member, files: [{ path: path.join(dropbox, 'notes.md'), name: 'notes.md' }], refused: () => false });
  assert.equal(again.files[0].path, path.join(dir, 'notes.md'));
  assert.equal(fs.readdirSync(dir).length, 3);
});

test('a refused or missing file keeps its own path and is named as failed', (t) => {
  // Value: protects=login files never reach an agent and a failure is never silent; fails_when=a refused file is copied or dropped without a word; why_new=owner 2026-12-07; seam=none
  const base = tempFolder(t);
  const member = path.join(base, 'Pam');
  fs.mkdirSync(member);
  const secret = path.join(base, '.netrc');
  fs.writeFileSync(secret, 'machine x password y');
  const files = [{ path: secret, name: '.netrc' }, { path: path.join(base, 'gone.pdf'), name: 'gone.pdf' }];
  const got = copyOwnerFiles({ folder: member, files, refused: (real) => real === secret });
  assert.deepEqual(got.failed, ['.netrc', 'gone.pdf']);
  assert.deepEqual(got.files, files);
  assert.equal(fs.existsSync(path.join(member, OWNER_FILES_FOLDER, '.netrc')), false);
});

test('the Ask me answer names the copies, held by the member doing the work', () => {
  // Value: protects=the answer text carries the member readable paths, and a failed copy holds the answer; fails_when=the text is built from the owner's paths or a failure sends anyway; why_new=owner 2026-12-07; seam=source pins
  const tab = read('src/renderer/src/components/AskMeTab.tsx');
  assert.match(tab, /const holder = raiser === MICHAEL_ID && worker \? worker : raiser;/);
  assert.match(tab, /await window\.cth\.copyOwnerFiles\(holder, files\)/);
  assert.match(tab, /if \(copied\.ok && copied\.failed\.length\) \{\s*setFilesFailed\(\{ key: row\.key, names: copied\.failed \}\);\s*setSending\(null\);\s*return false;/);
  assert.match(tab, /if \(copied\.ok\) given = copied\.files;\s*\}\s*const text = withAttachments\(words, given\);/);
  const main = read('src/main/index.ts');
  assert.match(main, /ipcMain\.handle\('ownerFiles:copy'/);
  assert.match(main, /const keys = new Set\(credentialFiles\(\)\.map\(\(f\) => resolve\(f\)\)\);/);
  const en = JSON.parse(read('src/renderer/src/i18n/locales/en.json'));
  assert.doesNotMatch(en.askMe.filesNotCopied, /[–—]| - /);
});

test('Talk to Michael copies attached files into his folder, and he hands them on with the message', () => {
  // Value: protects=a file the owner gives Michael from Dropbox reaches the member he hands the work to; fails_when=the message names the owner's paths, a failed copy sends anyway, or Michael passes paths alone; why_new=owner 2026-12-07; seam=source pins
  const send = read('src/renderer/src/shell/ownerSend.ts');
  assert.match(send, /const copied = await window\.cth\.copyOwnerFiles\(godId, attachments\)/);
  assert.match(send, /if \(copied\.ok && copied\.failed\.length\) return false;\s*if \(copied\.ok\) given = copied\.files;\s*\}\s*const body = withAttachments\(text, given\);/);
  const hive = read('src/main/hive.ts');
  assert.match(hive, /Files the owner attaches reach you as "Attached files:" lines, copied into the From the owner folder in your folder, which no team member can open: when you hand work that needs them to a team member, send the files with that message, "file" set to the file\\'s full path/);
  assert.match(hive, /Never pass the paths alone\./);
});
