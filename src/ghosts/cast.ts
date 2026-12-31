import { edge } from '../edge.ts';
import { WIDE, mouth } from '../face.ts';
import type { Attributes, Pack, Shape } from '../types.ts';
import { makeGhost } from './rig.ts';
import type { GhostSpec } from './rig.ts';

const both = (make: (side: number) => Shape): Shape[] => [-1, 1].map((side): Shape => ['g', '', { transform: `scale(${side} 1)` }, [make(side)]]);
const path = (d: string, fill: string, more: Attributes = {}): Shape => ['path', '', { d, fill, ...more }];
const line = (d: string, stroke: string, width: number): Shape => ['path', '', { d, stroke, fill: 'none', 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }];

const CAST = {
  boo: { light: '#ffffff', deep: '#cdccff', shade: '#9f9bf0', wide: 19.5, hem: 19, top: -25, bottom: 18, waves: 3, eyes: { gap: 7.4, size: 1.14 }, rest: mouth(3.6, 3.2) },
  hazel: {
    light: '#e6ccff', deep: '#a873f7', shade: '#7a45d6', wide: 18, hem: 20.5, top: -16, bottom: 18, waves: 4, eyes: { gap: 6.8, y: 0 }, mouthY: 10, fangs: 1, rest: mouth(3.6, 2),
    costume: {
      tilt: -5,
      front: [
        ['ellipse', '', { cy: 5.6, rx: 20, ry: 4.8, fill: '#3b1f7a' }], ['ellipse', '', { cy: 4.6, rx: 20, ry: 4.4, fill: '#5b32b0' }],
        path('M-10.500 4.500C-8-3-6-9 1-14 6-17 12-15 13.500-10.500 10-12 7.500-11 7.600-8 7.800-3 9.500 1 10.500 4.500Q0 8.500-10.500 4.500Z', '#5b32b0'), path('M-10.300 4.200Q0 8.400 10.400 4.200L9.200-.200Q0 3.600-9-.200Z', '#ffb52e'),
      ],
    },
  },
  wisp: { light: '#d8fff4', deep: '#4fe0c4', shade: '#1fae97', wide: 17.5, hem: 9, top: -19, bottom: 26, waves: 0, tip: [9, -31], eyes: { gap: 6.4, y: -2, size: 0.95 }, mouthY: 8, rest: mouth(2.4, 2) },
  nod: {
    light: '#c3d8ff', deep: '#6f97ff', shade: '#4868e2', wide: 19, hem: 19, top: -18, bottom: 18, waves: 3, eyes: { gap: 7.2, y: 1 }, mouthY: 9.5, isSleepy: true, rest: mouth(1.5, -1.2, 1.5),
    costume: {
      dangle: { at: [15, -6], shapes: [path('M7-8C16-9 23-3 23 6L18.500 7C17 2 13 0 8 0Z', '#3346c4'), ['circle', '', { cx: 21, cy: 9.500, r: 4.300, fill: '#fff', ...edge('#8fa6ee', 1.2) }]] },
      front: [path('M-15.500 6C-15-9 3-14 12-8 17-4 16 2 14.500 6Z', '#3d53dd'), ['rect', '', { x: -17.500, y: 3, width: 34, height: 6.400, rx: 3.200, fill: '#fff', ...edge('#8fa6ee', 1.2) }]],
    },
  },
  imp: {
    light: '#ffb3a1', deep: '#ff4b5c', shade: '#c9213f', cheeks: '#ffd0a0', wide: 18.5, hem: 18, top: -21, bottom: 18, waves: 5, eyes: { gap: 7, y: -3 }, mouthY: 7.5, fangs: 2, rest: mouth(4.8, 2.4, 3.4),
    costume: { back: both(() => path('M4 6C10 5 13 1 13.500-8.500 13.600-10.500 16-10.800 16.800-9 20-2 18.500 6 12 12Z', '#fff0d2', edge('#dca566', 1.4))) },
  },
  ogle: {
    light: '#c4f3ff', deep: '#3db9f5', shade: '#1787cc', wide: 17, hem: 17.5, top: -27, bottom: 18, waves: 3, eyes: { count: 1, y: -9, size: 1.16, white: 9.6 }, mouthY: 6.5, rest: mouth(3.4, 2.8),
    costume: { back: [line('M0 4C-1-1 1-4 5-5.500M0 4C-1 0-4-3-7-3', '#3db9f5', 2.8)] },
  },
  posy: {
    light: '#ffe2f1', deep: '#ff8fc6', shade: '#e2589b', cheeks: '#ff4f94', wide: 18.5, hem: 21.5, top: -21, bottom: 17, waves: 5, eyes: { gap: 7, y: -2 }, mouthY: 7.5, rest: mouth(2.6, 2.4),
    costume: { front: [['g', '', { transform: 'translate(10.500 4)' }, [...[edge('#ee8fbe', 2), {}].flatMap((more) => [0, 72, 144, 216, 288].map((turn): Shape => ['circle', '', { cy: -4.400, r: 3.700, fill: '#fff', transform: `rotate(${turn})`, ...more }])), ['circle', '', { r: 3.200, fill: '#ffc83d' }]]]] },
  },
  echo: {
    light: '#ffe6b0', deep: '#ffab3d', shade: '#e07d14', wide: 18, hem: 18, top: -21, bottom: 18, waves: 3, eyes: { gap: 6.8, y: -2 }, mouthY: 7.5, rest: mouth(3.8, 0.6, 5.4),
    costume: { front: [line('M-18.500 15C-19-9 19-9 18.500 15', '#ff4f7b', 4), ...both(() => ['rect', '', { x: 14.500, y: 11, width: 8.500, height: 15, rx: 4.200, fill: '#ff4f7b' }]), ...both(() => ['rect', '', { x: 14.500, y: 13, width: 3, height: 11, rx: 1.500, fill: '#c62a58' }])] },
  },
  mew: {
    light: '#8577e0', deep: '#4a3aa8', shade: '#2f2280', ink: '#ffe27a', cheeks: '#ff7eb0', wide: 18.5, hem: -10, top: -20, bottom: 25, waves: 0, eyes: { gap: 7.4, y: -2, size: 1.05 }, mouthY: 6.5, fangs: 1, rest: { ...mouth(2.6, 1.8), shine: 0 },
    arms: { from: [-10.5, 6, 9], rest: [-10.5, 15, 2.5, 15] },
    costume: {
      back: both(() => ['g', '', {}, [path('M4 4 14.500-8.300Q17.500-11 18-7L19 14Z', '#4a3aa8'), path('M9.500 3 14.800-4Q16-5 16 -3L16.500 9Z', '#ff8fc0')]]),
      face: both(() => line('M14.500 4.500 21 3M14.500 7.500 21 8.500', '#b9aeff', 1.2)),
    },
  },
  baron: {
    light: '#f4f7fb', deep: '#a9b8d0', shade: '#7486a6', wide: 17, hem: 19, top: -16, bottom: 18, waves: 4, eyes: { gap: 6.8, y: -1, size: 0.92 }, mouthY: 11, rest: mouth(1.6, 0.8),
    costume: {
      tilt: 9,
      front: [
        path('M-9.500 4-11-10.500Q0-14 11-10.500L9.500 4Q0 7-9.500 4Z', '#4a5678'), path('M-9.500 4-10-1.500Q0 2 10-1.500L9.500 4Q0 7-9.500 4Z', '#ff5a5f'), ['ellipse', '', { cy: 4.800, rx: 15.500, ry: 3.500, fill: '#4a5678' }],
      ],
      face: [
        path('M0 5.800C-3 3.600-7 5-8 8.500-9 10.500-11.500 10-12 8.500-12 13-5.500 13.500 0 9.300 5.500 13.500 12 13 12 8.500 11.500 10 9 10.500 8 8.500 7 5 3 3.600 0 5.800Z', '#4a5678'),
        ['circle', '', { cx: 6.800, cy: -1, r: 6.200, fill: '#fff', 'fill-opacity': 0.25, stroke: '#ffc23d', 'stroke-width': 1.700 }], line('M12.500 1.500Q15.500 8 13.500 14', '#ffc23d', 1.1),
      ],
    },
  },
  gulp: { light: '#e0ff9e', deep: '#74d63f', shade: '#45a01d', wide: 23, hem: 23, top: -19, bottom: 17, waves: 4, eyes: { gap: 9.5, y: -8, size: 0.72, white: 6.2 }, mouthY: 2.5, hasTongue: true, fangs: 2, rest: { ...mouth(9, 1.5, 17), cheeks: 0 } },
  linen: {
    light: '#fffdf8', deep: '#f3e2c8', shade: '#cbb08a', ink: '#2b2230', wide: 17.5, hem: 21, top: -26, bottom: 15, waves: 5, eyes: { gap: 6.6, y: -8, size: 1.2 }, mouthY: 3.5, rest: { ...WIDE, ...mouth(1.4, 0.2), shine: 0, cheeks: 0 },
    costume: {
      shoes: '#ff5148',
      body: [line('M-12 2Q-15 10-15 20M12.500 4Q14 11 13 20M3 11Q4 15 3 21', '#dcc6a2', 1.6), ['g', '', { transform: 'rotate(12 -8 12)' }, [['rect', '', { x: -12, y: 8, width: 8, height: 8, rx: 1.500, fill: '#7db7ff' }], line('M-10.500 6.800V9.200M-5.500 6.800V9.200M-10.500 14.800V17.200M-5.500 14.800V17.200', '#fff', 1)]]],
    },
  },
} satisfies Record<string, Omit<GhostSpec, 'name'>>;

export type GhostName = keyof typeof CAST;
export const GHOSTS = Object.keys(CAST) as GhostName[];

const made = Object.fromEntries(GHOSTS.map((name, i) => [name, makeGhost({ name, ...CAST[name] } as GhostSpec, i)])) as Record<GhostName, Pack>;
export const pickGhost = (name: GhostName = 'boo'): Pack => (Object.hasOwn(made, name) ? made[name] : made.boo);
