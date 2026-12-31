import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { pickCloud } from '../dist/clouds/cast.js';
import { CLOUDS, Cloud, STATES } from '../dist/react/clouds.js';
import { Cloud as ServerCloud } from '../dist/server/clouds.js';

const draw = (Kind, props) => renderToString(createElement(Kind, props));
const plain = (html) => html.replace(/id="[^"]*"|url\([^)]*\)|aria-label="\w+"/g, '');

test('every cloud draws every state, each a different picture', () => {
  for (const name of CLOUDS) {
    const pictures = STATES.map((state) => draw(ServerCloud, { name, state }));
    for (const picture of pictures) assert.doesNotMatch(picture, /NaN|undefined|Infinity|null/, name);
    assert.equal(new Set(pictures.map(plain)).size, STATES.length, name);
  }
  assert.equal(new Set(CLOUDS.map((name) => plain(draw(ServerCloud, { name })))).size, CLOUDS.length);
});

test('no pose uses a value that the cloud has no start for', () => {
  for (const name of CLOUDS) {
    const cloud = pickCloud(name);
    for (const state of STATES) for (const time of [0, 100, 300, 1000, 5000]) {
      for (const [key, value] of Object.entries(cloud.poses[state].act(time, time + 700, { x: 0, y: 0 }))) {
        assert.ok(key in cloud.rest || key === 'rate', `${name} ${state} ${key}`);
        assert.ok(Number.isFinite(value), `${name} ${state} ${key}`);
      }
    }
  }
});

for (const [where, Kind] of [['browser', Cloud], ['server', ServerCloud]]) test(`two clouds on one page never share an id (${where})`, () => {
  const html = renderToString(createElement('div', null, createElement(Kind, { name: 'puff' }), createElement(Kind, { name: 'puff' })));
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, id] of html.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(id), id);
});

test('unknown clouds fall back', () => assert.equal(pickCloud('nobody'), pickCloud('puff')));
