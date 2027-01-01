import assert from 'node:assert/strict';
import { test } from 'node:test';
import { busyTurns, idleTurns } from '../dist/crowd.js';

test('a few idle marks move in every frame, whatever their size', () => {
  assert.equal(idleTurns(1, 24, true), 1);
  assert.equal(idleTurns(12, 24, true), 1);
});

test('in a crowd, idle marks take turns if they are small or on a phone', () => {
  assert.equal(idleTurns(13, 200, false), 1);
  assert.equal(idleTurns(13, 64, false), 2);
  assert.equal(idleTurns(13, 200, true), 2);
  assert.equal(idleTurns(48, 46, true), 4);
});

test('busy marks only take turns on a phone, and only if many are busy', () => {
  assert.equal(busyTurns(12, true), 1);
  assert.equal(busyTurns(13, true), 2);
  assert.equal(busyTurns(48, false), 1);
});
