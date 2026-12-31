import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { pickGhost } from '../dist/ghosts/cast.js';
import { GHOSTS, Ghost, STATES, fromChatStatus } from '../dist/react/ghosts.js';
import { Ghost as ServerGhost } from '../dist/server/ghosts.js';
import { stillValues } from '../dist/still.js';

const draw = (Kind, props) => renderToString(createElement(Kind, props));

test('every ghost draws every state without a broken number', () => {
  for (const name of GHOSTS) for (const state of STATES) {
    assert.doesNotMatch(draw(ServerGhost, { name, state }), /NaN|undefined|Infinity|null/, `${name} ${state}`);
  }
});

test('every state of a ghost is a different picture', () => {
  for (const name of GHOSTS) assert.equal(new Set(STATES.map((state) => draw(ServerGhost, { name, state }).replace(/id="[^"]*"|url\([^)]*\)|aria-label="\w+"/g, ''))).size, STATES.length, name);
});

test('no pose uses a value that the ghost has no start for', () => {
  for (const name of GHOSTS) {
    const ghost = pickGhost(name);
    for (const state of STATES) for (const time of [0, 100, 300, 1000, 5000]) {
      const pose = ghost.poses[state].act(time, time + 700, { x: 0, y: 0 });
      for (const [key, value] of Object.entries(pose)) {
        assert.ok(key in ghost.rest, `${name} ${state} ${key}`);
        assert.ok(Number.isFinite(value), `${name} ${state} ${key}`);
      }
    }
    assert.ok(Object.values(stillValues(ghost, 'idle')).every(Number.isFinite), name);
  }
});

for (const [where, Kind] of [['browser', Ghost], ['server', ServerGhost]]) test(`two ghosts on one page never share an id (${where})`, () => {
  const html = renderToString(createElement('div', null, createElement(Kind, { name: 'gulp' }), createElement(Kind, { name: 'gulp' })));
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, id] of html.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(id), id);
});

test('it says its state, or nothing', () => {
  assert.match(draw(Ghost, { state: 'thinking' }), /role="img" aria-label="Thinking"/);
  assert.match(draw(Ghost, { state: 'thinking', label: '' }), /aria-hidden="true"/);
});

test('unknown names and states fall back', () => {
  assert.equal(pickGhost('nobody'), pickGhost('boo'));
  assert.match(draw(ServerGhost, { state: 'dancing' }), /aria-label="Idle"/);
});

test('it reads the status of useChat', () => {
  assert.deepEqual(['submitted', 'streaming', 'ready', 'error'].map(fromChatStatus), ['thinking', 'working', 'idle', 'error']);
});
