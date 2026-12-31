import type { Pack } from '../types.ts';
import { BIG, LAZY, ROUND, SHUT, SMILING, lips, makeMarble } from './rig.ts';
import type { MarbleSpec } from './rig.ts';

const CAST = {
  sol: { base: '#ff8a2b', spots: ['#ff2f7d', '#ffd429', '#ff5a36', '#fff27a'], ink: '#4d0b1e', cheeks: '#ff2f6d', rest: { ...ROUND, ...lips(4.4, 0.6, 8) } },
  dusk: { base: '#6a3df0', spots: ['#2a1a9e', '#ff6b7f', '#a94bff', '#ffb36b'], ink: '#ffffff', eyes: { gap: 7.8 }, rest: { ...LAZY, ...lips(3, 1.6), skew: 1, mouthX: 1.5 } },
  lagoon: { base: '#1fb8f0', spots: ['#0b57e0', '#5dffd0', '#19d3e6', '#d6fff0'], ink: '#04285e', eyes: { gap: 7.4, y: -2, size: 1.25, pupil: 2.7 }, mouthY: 7.5, rest: { ...ROUND, eyeWide: 4.2, ...lips(1.5, -1.5, 1.7) } },
  peach: { base: '#ffa48a', spots: ['#ff4f86', '#ffd9a0', '#ff8fb8', '#fff0d6'], ink: '#6b1136', cheeks: '#ff4a86', mouthY: 5, rest: { ...SMILING, ...lips(2.4, 2.4), cheeks: 1 } },
  aurora: { base: '#18c99b', spots: ['#5a2df5', '#7dffa6', '#12b5e8', '#e2ff8a'], ink: '#0a1f45', eyes: { count: 1, size: 1.85, y: -3, pupil: 1.9, iris: '#6a4bff' }, mouthY: 10.5, rest: { ...ROUND, eyeWide: 4.4, ...lips(3, 2.4) } },
  ultra: { base: '#2f49ff', spots: ['#1a0fb8', '#29d8ff', '#8a3dff', '#7fa8ff'], ink: '#ffffff', eyes: { gap: 6.4 }, rest: { ...ROUND, eyeWide: 2.3, top: 5, bottom: 5, ...lips(2.4, 2) } },
  ember: { base: '#ff4326', spots: ['#8f0d3f', '#ffa01f', '#ff1f4f', '#ffdf5c'], ink: '#3b0414', hasTeeth: true, eyes: { gap: 7.6 }, rest: { ...LAZY, slant: 1.9, top: 0.2, ...lips(4.4, -0.4, 5.4), skew: 0.5 } },
  lime: { base: '#9be82e', spots: ['#0c9c74', '#f4ff4f', '#3fd45a', '#fdffc2'], ink: '#0a3b2c', eyes: { gap: 12.5, size: 0.78, y: -2 }, mouthY: 3, rest: { ...ROUND, ...lips(6.5, 5.5) } },
  berry: { base: '#f53bb8', spots: ['#5a1fd6', '#ff7ac8', '#c42bff', '#ffc2e6'], ink: '#3a0a5c', cheeks: '#ffd3ee', rest: { ...ROUND, ...lips(3.8, 3), wink: 1, blep: 1 } },
  nova: { base: '#1c1547', spots: ['#ff2fa0', '#19e0ff', '#2c6bff', '#b48cff'], ink: '#ffffff', eyes: { gap: 8.6 }, mouthY: 4.5, rest: { ...ROUND, eyeWide: 2.9, top: 3.4, bottom: 3.4, ...lips(3.8, 1.4), cat: 1.6 } },
  pearl: { base: '#f1ecff', spots: ['#a99bff', '#ffd0ea', '#a8ecff', '#fff6c9'], ink: '#41348a', lights: '#7a63ee', cheeks: '#ff8fc0', isSleepy: true, mouthY: 6, rest: { ...SHUT, ...lips(1.3, -1.1, 1.5), cheeks: 0.9 } },
  melon: { base: '#ff5c8d', spots: ['#ff2f62', '#ffd84f', '#ff9ad2', '#a8ffd0'], ink: '#57082f', hasTeeth: true, eyes: { gap: 7.6, y: -2, size: 1.1, pupil: 2.3 }, mouthY: 7.5, rest: { ...BIG, uneven: 0.2, ...lips(5, 0.6, 7) } },
} satisfies Record<string, MarbleSpec>;

export type MarbleName = keyof typeof CAST;
export const MARBLES = Object.keys(CAST) as MarbleName[];

const packs = Object.fromEntries(MARBLES.map((name, i) => [name, makeMarble(name, CAST[name], i)])) as Record<MarbleName, Pack>;
export const pickMarble = (name: MarbleName | undefined): Pack => (name && Object.hasOwn(packs, name) ? packs[name] : packs.sol);
