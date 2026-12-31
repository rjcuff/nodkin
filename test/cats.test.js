import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { pickCat } from '../dist/cats/cast.js';
import { CATS, Cat, STATES } from '../dist/react/cats.js';
import { Cat as ServerCat } from '../dist/server/cats.js';

const draw = (Kind, props) => renderToString(createElement(Kind, props));
const plain = (html) => html.replace(/id="[^"]*"|url\([^)]*\)|aria-label="\w+"/g, '');

test('every cat draws every state, each a different picture', () => {
  for (const name of CATS) {
    const pictures = STATES.map((state) => draw(ServerCat, { name, state }));
    for (const picture of pictures) assert.doesNotMatch(picture, /NaN|undefined|Infinity|null/, name);
    assert.equal(new Set(pictures.map(plain)).size, STATES.length, name);
  }
  assert.equal(new Set(CATS.map((name) => plain(draw(ServerCat, { name })))).size, CATS.length);
});

test('no pose uses a value that the cat has no start for', () => {
  for (const name of CATS) {
    const cat = pickCat(name);
    for (const state of STATES) for (const time of [0, 100, 300, 1000, 5000]) {
      for (const [key, value] of Object.entries(cat.poses[state].act(time, time + 700, { x: 0, y: 0 }))) {
        assert.ok(key in cat.rest || key === 'rate', `${name} ${state} ${key}`);
        assert.ok(Number.isFinite(value), `${name} ${state} ${key}`);
      }
    }
  }
});

for (const [where, Kind] of [['browser', Cat], ['server', ServerCat]]) test(`two cats on one page never share an id (${where})`, () => {
  const html = renderToString(createElement('div', null, createElement(Kind, { name: 'toast' }), createElement(Kind, { name: 'toast' })));
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, id] of html.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(id), id);
});

test('unknown cats fall back', () => assert.equal(pickCat('nobody'), pickCat('toast')));
