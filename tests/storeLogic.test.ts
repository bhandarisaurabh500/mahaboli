// Run with: npm test  (Node's built-in test runner; Node strips the TypeScript types)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { backupKey, isEntry, isQuotaError, parseStored } from '../src/lib/storeLogic.ts';

const ok = { id: 'a', text: 'खंय जातंस?', dialect: 'मालवणी', meaning: 'कुठे जातोस?' };

test('valid stored list loads', () => {
  const r = parseStored(JSON.stringify([ok]));
  assert.deepEqual(r, { ok: true, entries: [ok] });
});

test('empty list is valid, not corrupt', () => {
  assert.deepEqual(parseStored('[]'), { ok: true, entries: [] });
});

test('broken JSON is reported as corrupt so it gets backed up, not overwritten', () => {
  assert.deepEqual(parseStored('[{"id":'), { ok: false });
});

test('non-array JSON is corrupt', () => {
  assert.deepEqual(parseStored('null'), { ok: false });
  assert.deepEqual(parseStored('{"id":"a"}'), { ok: false });
});

test('malformed items are skipped, good ones kept', () => {
  const r = parseStored(JSON.stringify([ok, null, 5, { id: 1 }, { ...ok, id: 'b' }]));
  assert.equal(r.ok, true);
  assert.deepEqual(r.ok && r.entries.map((e) => e.id), ['a', 'b']);
});

test('isEntry needs id, text and dialect as strings', () => {
  assert.equal(isEntry(ok), true);
  assert.equal(isEntry({ ...ok, text: undefined }), false);
  assert.equal(isEntry('x'), false);
});

test('quota errors are recognised across browsers', () => {
  assert.equal(isQuotaError({ name: 'QuotaExceededError' }), true);
  assert.equal(isQuotaError({ name: 'NS_ERROR_DOM_QUOTA_REACHED' }), true);
  assert.equal(isQuotaError({ code: 22 }), true);
  assert.equal(isQuotaError(new Error('The quota has been exceeded.')), true);
});

test('ordinary errors are not mistaken for quota errors', () => {
  assert.equal(isQuotaError(new Error('Disk is full of cats')), false);
  assert.equal(isQuotaError(new Error('network failed')), false);
  assert.equal(isQuotaError(null), false);
});

test('each backup gets its own key', () => {
  assert.notEqual(backupKey('k', 1), backupKey('k', 2));
  assert.equal(backupKey('k', 5), 'k.corrupt-backup.5');
});
