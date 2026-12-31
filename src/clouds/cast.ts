import { edge } from '../edge.ts';
import { ASLEEP, HAPPY, mouth } from '../face.ts';
import { times } from '../math.ts';
import type { Attributes, Pack, Shape } from '../types.ts';
import { makeCloud } from './rig.ts';
import type { CloudSpec } from './rig.ts';

const path = (d: string, fill: string, more: Attributes = {}): Shape => ['path', '', { d, fill, ...more }];
const line = (d: string, stroke: string, width: number, more: Attributes = {}): Shape => ['path', '', { d, stroke, fill: 'none', 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...more }];
const oval = (cx: number, cy: number, rx: number, ry: number, fill: string, more: Attributes = {}): Shape => ['ellipse', '', { cx, cy, rx, ry, fill, ...more }];
const star = (x: number, y: number, size: number, fill: string): Shape => path('M0-4.200Q.700-.700 4.200 0 .700.700 0 4.200-.700.700-4.200 0-.700-.700 0-4.200Z', fill, { transform: `translate(${x} ${y}) scale(${size})`, ...edge('#d99a1c', 0.8) });
const BOLT = 'M2-7-5.500 1.500H-1L-3 8 5.500-1.500H1L4-7Z';
const bolt = (x: number, y: number, size: number) => path(BOLT, '#ffd93b', { transform: `translate(${x} ${y}) scale(${size})`, stroke: '#ffd93b', 'stroke-width': 1.4, 'stroke-linejoin': 'round' });
const FLAKE = 'M-.900-4.600H.900V-1.600L3.300-3.100 4.200-1.500 1.800 0 4.200 1.500 3.300 3.100 .900 1.600V4.600H-.900V1.600L-3.300 3.100-4.200 1.500-1.800 0-4.200-1.500-3.300-3.100-.900-1.600Z';
const SPRINKLE = 'M-1.300-3A1.300 1.300 0 0 1 1.300-3V3A1.300 1.300 0 0 1-1.300 3Z';
const LEAF = 'M0-4C4-2.500 3.600 2.500 0 4-3.600 2.500-4-2.500 0-4Z';
const SPARK = 'M0-3.600 2.600 0 0 3.600-2.600 0Z';

const CAST = {
  puff: { light: '#ffffff', deep: '#c5d9ff', shade: '#86a5ea' },
  sunny: {
    light: '#fff8e6', deep: '#ffd3a3', shade: '#e2935a', cheek: '#ff7f6a', rest: { ...HAPPY, thick: 3.2, shine: 0, cheeks: 1 },
    spin: { x: 13, y: -12, art: [line(times(10, (i) => { const [x, y] = [Math.cos(i * 0.6283), Math.sin(i * 0.6283)].map((v) => Math.round(v * 100) / 100); return `M${x * 14.5} ${y * 14.5}L${x * 18} ${y * 18}`; }).join(''), '#ffb81f', 3)] },
    back: [['circle', '', { cx: 13, cy: -12, r: 11.5, fill: '#f29a12' }], ['circle', '', { cx: 12.3, cy: -12.6, r: 10.8, fill: '#ffd23f' }]],
  },
  grumble: {
    light: '#9a94dc', deep: '#4f4a94', shade: '#302b66', ink: '#ffffff', cheek: '#ff6fae', rest: { brow: -1, open: 0.86, shine: 0, cheeks: 0, ...mouth(2.8, -2.2) },
    under: [bolt(-7, 19, 0.95), bolt(8, 20, 0.75)],
  },
  dusky: {
    light: '#ffc6e6', deep: '#a873ff', shade: '#6a3fce', cheek: '#ff5f9c', isSleepy: true, rest: { ...ASLEEP, thick: 3, shine: 0, cheeks: 1, ...mouth(1.4, -0.8, 1.4) },
    back: [path('M-11-25A10.500 10.500 0 1 0-6.500-9 9 9 0 0 1-11-25Z', '#ffe9a0', edge('#d9a93a', 1.2)), star(18, -19.5, 1.05, '#ffe27a'), star(25, -12.5, 0.62, '#ffe27a')],
  },
  frosty: {
    light: '#f4fdff', deep: '#a5e4fb', shade: '#54afdc', rain: '#9fe2ff', falls: FLAKE,
    under: [path('M-14 13H-8L-11 22ZM-6 13H1L-2.500 26ZM4 13H9L6.500 20.500ZM11 13H16L13.500 23Z', '#d6f5ff', { stroke: '#7cc9ee', 'stroke-width': 1.2, 'stroke-linejoin': 'round' })],
    hat: [
      path('M-10.500-13C-10.500-23-5-26 0-26S10.500-23 10.500-13Z', '#ff5f6d', edge('#c02b45', 1.2)), line('M-4-24.500-4.500-14M4-24.500 4.500-14', '#ff929b', 2),
      path('M-11-16.500H11A2.300 2.300 0 0 1 11-11.500H-11A2.300 2.300 0 0 1-11-16.500Z', '#ffffff', edge('#c02b45', 1)), ['circle', '', { cy: -26.500, r: 3.600, fill: '#ffffff', ...edge('#c02b45', 1) }],
    ],
  },
  floss: {
    light: '#ffd9f0', deep: '#ff8fcf', shade: '#d14f9f', cheek: '#e23c8a', rain: '#ff8fcf', falls: SPRINKLE, rest: { ...mouth(3.4, 0.2, 4.4) },
    marks: [oval(20, -2, 15, 14, '#8fd6ff', { 'fill-opacity': 0.75 }), line('M-19 5C-21-1-15-5-10.500-2M9-9C14-11 19-7 17-2M-6-14C-3-19 4-19 6-14', '#ffffff', 2, { 'stroke-opacity': 0.55 })],
    under: [path('M-6.500 12H6.500L1.500 28.500Q0 30-1.500 28.500Z', '#ffffff', edge('#c9a8bd', 1.2)), path('M-5.600 15 5.900 13.800 4.800 17.500-4.600 18.500ZM-3.600 21.800 3.800 21 2.800 24.300-2.700 24.900Z', '#ff6fb5')],
  },
  drizzle: {
    light: '#bfe0ff', deep: '#4f94f5', shade: '#2359c4', rest: { ...mouth(2.6, 1.6), cheeks: 1 },
    hat: [['g', '', { transform: 'rotate(9 0 -14)' }, [
      line('M0-29V-10', '#ffffff', 1.900), path('M-17.500-17C-17-27-8-30.500 0-30.500S17-27 17.500-17Q14.500-20 11.700-17 8.800-20 5.900-17 3-20 0-17-3-20-5.900-17-8.800-20-11.700-17-14.500-20-17.500-17Z', '#ffcf3f', edge('#c98a10', 1.2)),
      path('M-5.900-17C-6-24-3-29 0-30.500 3-29 6-24 5.900-17Q3-20 0-17-3-20-5.900-17Z', '#ff8a3d'), ['circle', '', { cy: -31, r: 1.500, fill: '#ffffff' }],
    ]]],
  },
  sundae: {
    light: '#fffaf0', deep: '#ffe2bd', shade: '#cf9d6b', rain: '#ff5f8f', falls: SPRINKLE, rest: { cheeks: 1 },
    marks: [path('M-30-30H30V-3Q25.500 1.500 22.500-3.500 19-8 15.500-6.500 13-5.500 12.500-9 9-13.500 4.500-11.500 2-10-1-11.500-6-14-9-9.500-11-5.500-14.500-7.500-18-9-20-4-23 1-30-3Z', '#7a4a33'), line('M-18-7.500-16.500-9.500M-3-16 0-16.500M15-11 17-9.500', '#a8704f', 1.700)],
    hat: [line('M.500-23C1-28 4-30.500 7.500-31', '#4c9a3f', 1.700), ['circle', '', { cy: -20.500, r: 4.900, fill: '#e02a4d', ...edge('#98142f', 1.1) }], ['circle', '', { cx: -1.700, cy: -22.200, r: 1.300, fill: '#ff9fb0' }]],
  },
  cinder: {
    light: '#7d6a8c', deep: '#40344f', shade: '#231a30', ink: '#ffc94a', cheek: '#ff6a2b', rain: '#ff8a2b', falls: SPARK, rest: { shine: 0, cheeks: 1, ...mouth(3.2, 1.4) },
    marks: [oval(0, 19, 27, 9, '#ff6a2b', { 'fill-opacity': 0.85 }), oval(0, 20.500, 20, 6.500, '#ffc94a', { 'fill-opacity': 0.9 })],
  },
  sprout: {
    light: '#eafff0', deep: '#94e5b0', shade: '#3fae72', rain: '#4fc27a', falls: LEAF, rest: { ...mouth(3.6, 0.2, 4.6), cheeks: 1 },
    hat: [
      line('M0-14C.700-18-.300-20.500 0-23', '#2f9a58', 2.200), path('M0-22.500C-2-29.500-9-31.500-14-29.500-13-23.500-6.500-20.500 0-22.500Z', '#4fcf7c', edge('#23804a', 1.1)), path('M0-22.500C1.500-28 7-30 11.500-28.500 11-23 5.500-20.500 0-22.500Z', '#37b566', edge('#23804a', 1.1)),
      line('M-2.500-23.700Q-6.500-26-10-27.200', '#b8f5cb', 1.200),
    ],
  },
  baa: {
    light: '#ffffff', deep: '#ece7f2', shade: '#b0a6c4', ink: '#ffffff', cheek: '#ff7fa8', rest: { shine: 0, ...mouth(2, 1.2) }, eyes: { gap: 5, y: 0, size: 0.8 },
    under: [line('M-10 13V21.500M-4 13V22.500M5 13V22.500M11 13V21.500', '#3a3048', 3.900)],
    marks: [line('M-19 7C-22 2-16-2-13 2M14-7C18-9 21-5 18-2M-5-15C-2-19 4-18 4-14M17 9C21 8 21 4 18 3', '#cfc6de', 1.900)],
    mask: [path('M-9.500-5C-14-8-18.500-6.500-18.500-3.500-17 0-13 1-10-.500ZM9.500-5C14-8 18.500-6.500 18.500-3.500 17 0 13 1 10-.500Z', '#3a3048'), path('M0-9C7-9 11-5 11 1 11 8 7 13 0 13S-11 8-11 1C-11-5-7-9 0-9Z', '#3a3048'), path('M-8-8.500C-9-13-4-14-3-12-1-15 4-14.500 4-12 7-13.500 10-11 8-8.500 5-5.500-5-5.500-8-8.500Z', '#ffffff', edge('#b0a6c4', 1))],
  },
  ace: {
    light: '#ffe9dc', deep: '#ffb08f', shade: '#cf6a4c', rest: { uneven: 0.12, ...mouth(3, 2) }, eyes: { y: 0.6 }, hatSinks: 0,
    hat: [
      line('M-23-7Q0-15 23-7', '#5a3a2c', 3), ...[-7.200, 7.200].flatMap((x): Shape[] => [oval(x, -12, 6.500, 5.300, '#8a5a3c', edge('#4c2c1c', 1)), oval(x, -12, 4.700, 3.600, '#7fdcff'), line(`M${x - 2.300}-12.600Q${x - 1.300}-14 ${x + 0.400}-14`, '#ffffff', 1.300)]),
    ],
    back: [path('M20 9C27 6 29 10 35 7L33.500 13C28 15 26 11.500 20 14Z', '#e8344e', edge('#a01530', 1))],
  },
} satisfies Record<string, CloudSpec>;

export type CloudName = keyof typeof CAST;
export const CLOUDS = Object.keys(CAST) as CloudName[];
const packs = Object.fromEntries(CLOUDS.map((name, i) => [name, makeCloud(name, CAST[name], i)])) as Record<CloudName, Pack>;

export const pickCloud = (name: CloudName | undefined): Pack => (name && Object.hasOwn(packs, name) ? packs[name] : packs.puff);
