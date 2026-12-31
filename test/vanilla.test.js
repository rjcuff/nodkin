import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as all from '../dist/index.js';
import { GHOSTS, MARBLES, STATES, toSvg } from '../dist/vanilla.js';

test('no name is in two packs', () => assert.equal(new Set([...GHOSTS, ...MARBLES]).size, GHOSTS.length + MARBLES.length));

test('every character is a whole file as text', () => {
  const files = [...GHOSTS, ...MARBLES].map((name) => toSvg({ name, state: 'done', size: 64 }));
  for (const file of files) assert.match(file, /^<svg xmlns="[^"]+" [^>]*viewBox="-9 -9 82 82".* width="64" height="64">.*<\/svg>$/s);
  assert.equal(new Set(files.map((file) => file.replace(/mark\w+-/g, ''))).size, files.length);
});

test('text from outside cannot leave its attribute', () => assert.doesNotMatch(toSvg({ label: '"><script>' }), /<script>/));

test('the main import has every pack', () => {
  assert.deepEqual(Object.keys(all).sort(), ['GHOSTS', 'Ghost', 'MARBLES', 'Marble', 'STATES', 'fromChatStatus']);
  assert.equal(STATES.length, 7);
});
