import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { pickMarble } from '../dist/marbles/cast.js';
import { MARBLES, Marble, STATES } from '../dist/react/marbles.js';
import { Marble as ServerMarble } from '../dist/server/marbles.js';

const draw = (Kind, props) => renderToString(createElement(Kind, props));
const plain = (html) => html.replace(/id="[^"]*"|url\([^)]*\)|aria-label="\w+"/g, '');

test('every marble draws every state, each a different picture', () => {
  for (const name of MARBLES) {
    const pictures = STATES.map((state) => draw(ServerMarble, { name, state }));
    for (const picture of pictures) assert.doesNotMatch(picture, /NaN|undefined|Infinity|null/, name);
    assert.equal(new Set(pictures.map(plain)).size, STATES.length, name);
  }
  assert.equal(new Set(MARBLES.map((name) => plain(draw(ServerMarble, { name })))).size, MARBLES.length);
});

test('no pose uses a value that the marble has no start for', () => {
  for (const name of MARBLES) {
    const marble = pickMarble(name);
    for (const state of STATES) for (const time of [0, 100, 300, 1000, 5000]) {
      for (const [key, value] of Object.entries(marble.poses[state].act(time, time + 700, { x: 0, y: 0 }))) {
        assert.ok(key in marble.rest || key === 'rate', `${name} ${state} ${key}`);
        assert.ok(Number.isFinite(value), `${name} ${state} ${key}`);
      }
    }
  }
});

for (const [where, Kind] of [['browser', Marble], ['server', ServerMarble]]) test(`two marbles on one page never share an id (${where})`, () => {
  const html = renderToString(createElement('div', null, createElement(Kind, { name: 'sol' }), createElement(Kind, { name: 'sol' })));
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, id] of html.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(id), id);
});

test('unknown marbles fall back', () => assert.equal(pickMarble('nobody'), pickMarble('sol')));
