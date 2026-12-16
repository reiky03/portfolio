const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../public/appVideo/history-store.js'), 'utf8');
const context = { window: {} };
vm.runInNewContext(source, context);
const history = context.window.AppVideoHistory;

test('keeps latest distinct items first and separates menus', () => {
  let entries = [];
  entries = history.upsert(entries, { kind: 'drama', id: 'a', episodeIndex: 0, timeSec: 12 }, 100);
  entries = history.upsert(entries, { kind: 'adult18', id: 'b', episodeIndex: 1, timeSec: 5 }, 200);
  entries = history.upsert(entries, { kind: 'drama', id: 'a', episodeIndex: 2, timeSec: 30 }, 300);
  assert.deepEqual(Array.from(entries, x => x.id), ['a', 'b']);
  assert.equal(entries[0].episodeIndex, 2);
  assert.equal(history.forKind(entries, 'drama').length, 1);
  assert.equal(history.forKind(entries, 'adult18').length, 1);
});

test('rejects malformed entries, clamps positions, and caps history', () => {
  assert.equal(history.upsert([], { kind: 'drama', id: '' }, 1).length, 0);
  const entry = history.upsert([], { kind: 'comic', id: 'c', chapterIndex: -3, pageIndex: 2.8 }, 1)[0];
  assert.equal(entry.chapterIndex, 0);
  assert.equal(entry.pageIndex, 2);
  let entries = [];
  for (let i = 0; i < 110; i++) entries = history.upsert(entries, { kind: 'comic', id: String(i) }, i);
  assert.equal(entries.length, 100);
  assert.equal(entries[0].id, '109');
});

test('does not let a stale progress event move an older item to the front', () => {
  let entries = history.upsert([], { kind: 'drama', id: 'a', episodeIndex: 3, timeSec: 60 }, 200);
  entries = history.upsert(entries, { kind: 'drama', id: 'a', episodeIndex: 2, timeSec: 20 }, 100);
  assert.equal(entries[0].episodeIndex, 3);
  assert.equal(entries[0].timeSec, 60);
});

test('merges cloud and local progress by timestamp and accepts old backups', () => {
  const local = history.upsert([], { kind: 'drama', id: 'a', episodeIndex: 4, timeSec: 55 }, 300);
  const remote = history.upsert([], { kind: 'drama', id: 'a', episodeIndex: 2, timeSec: 10 }, 200);
  remote.push({ kind: 'comic', id: 'c', chapterIndex: 1, pageIndex: 8, updatedAt: 400 });
  const merged = history.merge(local, remote);
  assert.equal(merged[0].id, 'c');
  assert.equal(merged[1].episodeIndex, 4);
  assert.equal(history.sanitize(undefined).length, 0);
});
