// Directive credit rules (src/utils/directives.js): the ram and strike
// paths must credit exactly what the printed directive text promises.
import test from 'node:test';
import assert from 'node:assert/strict';
import { directiveMatchesKill, nextUnclaimedDirectiveIndex } from '../src/utils/directives.js';

test('any: every structure counts, ram or strike', () => {
  for (const via of ['ram', 'strike']) {
    assert.equal(directiveMatchesKill('any', 'bunker', via), true);
    assert.equal(directiveMatchesKill('any', 'factory', via), true);
  }
});

test('radar: radar and air_defense count on both paths, nothing else', () => {
  for (const via of ['ram', 'strike']) {
    assert.equal(directiveMatchesKill('radar', 'radar', via), true);
    assert.equal(directiveMatchesKill('radar', 'air_defense', via), true);
    assert.equal(directiveMatchesKill('radar', 'bunker', via), false);
    assert.equal(directiveMatchesKill('radar', 'factory', via), false);
  }
});

test('refinery: refinery and factory count on both paths, nothing else', () => {
  for (const via of ['ram', 'strike']) {
    assert.equal(directiveMatchesKill('refinery', 'refinery', via), true);
    assert.equal(directiveMatchesKill('refinery', 'factory', via), true);
    assert.equal(directiveMatchesKill('refinery', 'radar', via), false);
  }
});

test('bunker: bunkers only, both paths', () => {
  for (const via of ['ram', 'strike']) {
    assert.equal(directiveMatchesKill('bunker', 'bunker', via), true);
    assert.equal(directiveMatchesKill('bunker', 'refinery', via), false);
  }
});

test('jeep_ram and thunder stay path-specific', () => {
  assert.equal(directiveMatchesKill('jeep_ram', 'bunker', 'ram'), true);
  assert.equal(directiveMatchesKill('jeep_ram', 'bunker', 'strike'), false);
  assert.equal(directiveMatchesKill('thunder', 'bunker', 'strike', true), true);
  assert.equal(directiveMatchesKill('thunder', 'bunker', 'strike', false), false);
  assert.equal(directiveMatchesKill('thunder', 'bunker', 'ram', true), false);
  assert.equal(directiveMatchesKill('total_damage', 'bunker', 'strike'), false);
  assert.equal(directiveMatchesKill('nonsense', 'bunker', 'ram'), false);
});

test('next unclaimed: advances, wraps, skips claimed and just-claimed', () => {
  const dirs = [
    { id: 'dir_1', claimed: true },
    { id: 'dir_2', claimed: false },
    { id: 'dir_3', claimed: false },
  ];
  assert.equal(nextUnclaimedDirectiveIndex(dirs, 0, 'dir_1'), 1);
  assert.equal(nextUnclaimedDirectiveIndex(dirs, 1, 'dir_2'), 2);
  // Wrapping past the end skips the claimed first directive.
  assert.equal(nextUnclaimedDirectiveIndex(dirs, 2, 'dir_3'), 1);
  // Just-claimed flag not yet in the snapshot: still never re-selected.
  const stale = [
    { id: 'dir_1', claimed: false },
    { id: 'dir_2', claimed: false },
  ];
  assert.equal(nextUnclaimedDirectiveIndex(stale, 0, 'dir_1'), 1);
});

test('next unclaimed: all claimed stays put; malformed input is safe', () => {
  const done = [
    { id: 'dir_1', claimed: true },
    { id: 'dir_2', claimed: true },
  ];
  assert.equal(nextUnclaimedDirectiveIndex(done, 1, 'dir_2'), 1);
  assert.equal(nextUnclaimedDirectiveIndex([], 0, 'dir_1'), 0);
  assert.equal(nextUnclaimedDirectiveIndex(null, 0, 'dir_1'), 0);
  assert.equal(nextUnclaimedDirectiveIndex(done, Number.NaN, 'dir_1'), 0);
});
