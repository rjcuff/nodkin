import assert from 'node:assert/strict';
import { test } from 'node:test';
import { turnsFor } from '../dist/crowd.js';

test('a few marks move in every frame, whatever their size', () => {
  assert.equal(turnsFor(1, 24, true), 1);
  assert.equal(turnsFor(12, 24, true), 1);
});

test('in a crowd, small marks and marks on a phone take turns', () => {
  assert.equal(turnsFor(13, 200, false), 1);
  assert.equal(turnsFor(13, 64, false), 2);
  assert.equal(turnsFor(13, 200, true), 2);
  assert.equal(turnsFor(48, 46, true), 4);
});
