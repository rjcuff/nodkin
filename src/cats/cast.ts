import { edge } from '../edge.ts';
import { ASLEEP, HAPPY } from '../face.ts';
import type { Attributes, Pack, Shape } from '../types.ts';
import { SMUG, lips, makeCat } from './rig.ts';
import type { CatSpec } from './rig.ts';

const path = (d: string, fill: string, more: Attributes = {}): Shape => ['path', '', { d, fill, ...more }];
const line = (d: string, stroke: string, width: number): Shape => ['path', '', { d, stroke, fill: 'none', 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }];
const oval = (cx: number, cy: number, rx: number, ry: number, fill: string, more: Attributes = {}): Shape => ['ellipse', '', { cx, cy, rx, ry, fill, ...more }];
const star = (x: number, y: number, size: number, fill: string): Shape => path('M0-4.200Q.700-.700 4.200 0 .700.700 0 4.200-.700.700-4.200 0-.700-.700 0-4.200Z', fill, { transform: `translate(${x} ${y}) scale(${size})` });

const CAST = {
  toast: {
    light: '#ffd48f', deep: '#ff9a3d', shade: '#cf6414', whiskers: '#fff6e6', paws: '#ffe6c2', yarn: '#3f8cff', tail: { tip: '#ffe6c2' },
    marks: [line('M0-15V-10.500M-4.400-14.500V-11.500M4.400-14.500V-11.500M-22 6Q-18 7-16 6M-22.500 11.500Q-19 12.500-17 11.500M22 6Q18 7 16 6M22.500 11.500Q19 12.500 17 11.500', '#d9701c', 2.3)],
  },
  miso: { light: '#655e94', deep: '#322c57', shade: '#1b1738', ink: '#ffe04f', ear: '#9a83e6', whiskers: '#a29bd0', paws: '#5b5488', nose: '#ff8fb0', yarn: '#ff4f7b', eyes: { iris: '#ffe04f', gap: 7.2 }, rest: { ...lips(3.2, 1.3, 2.8) } },
  mochi: {
    light: '#ffffff', deep: '#e7e4f7', shade: '#aaa5d2', whiskers: '#b9b4dc', paws: '#ffffff', yarn: '#28c7a0', tail: { tip: '#ff9d52' },
    marks: [oval(14, -14, 12, 12, '#ff9d52'), oval(-20, 14, 10, 9.5, '#4a4470')], rest: { ...HAPPY, thick: 3, shine: 0, cheeks: 1 },
  },
  tux: {
    light: '#8fa3c9', deep: '#52659a', shade: '#34426c', whiskers: '#ffffff', paws: '#ffffff', yarn: '#ffc12e', tail: { tip: '#ffffff' },
    marks: [path('M0-8C4-4 10.500 0 10.500 6 10.500 12 14 22 0 22-14 22-10.500 12-10.500 6-10.500 0-4-4 0-8Z', '#ffffff')],
    front: [path('M0 12.500-7 8.800V16.200ZM0 12.500 7 8.800V16.200Z', '#ff4f6d', { stroke: '#ff4f6d', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }), ['circle', '', { cy: 12.5, r: 2.1, fill: '#c92a49' }]],
  },
  latte: {
    light: '#fff6e8', deep: '#eed9bd', shade: '#b8946c', ear: '#a9775a', whiskers: '#ffffff', paws: '#7a5140', nose: '#4b2c28', yarn: '#ff8fb8', tail: { tip: '#6b4436' }, eyes: { iris: '#5cc3ff', gap: 7 }, rest: { pupil: 1.6, ...lips(2.8, 1.2, 2.6) },
    marks: [path('M-22-28H-7L-9.500-14Q-14-13-17-8ZM22-28H7L9.500-14Q14-13 17-8Z', '#6b4436'), oval(0, 2, 11.5, 8.5, '#8a5f4c', { 'fill-opacity': 0.9 })],
  },
  earl: {
    light: '#d5dbe8', deep: '#8f9ab4', shade: '#5f6a86', whiskers: '#ffffff', paws: '#e9edf5', yarn: '#8a5cff', wide: 1.08, tail: { wide: 8.6 }, eyes: { iris: '#ffb52e', gap: 7.4 }, rest: { ...lips(3, 2.7, -0.4), brow: -1, open: 0.72, pupil: 1.1 },
    marks: [path('M0-6C6-6 13-2 13 4 13 9 8 10 5 13L3 11 0 15-3 11-5 13C-8 10-13 9-13 4-13-2-6-6 0-6Z', '#e9edf5')],
  },
  taffy: {
    light: '#ffe3f2', deep: '#ff93c8', shade: '#d9559a', ear: '#ff5fa2', whiskers: '#ffffff', paws: '#fff2f9', nose: '#e23c80', yarn: '#7a5cff', wide: 0.94, eyes: { size: 1.12 }, rest: { cheeks: 0.9, ...lips(2.6, 1, 2.6) },
    hat: [['g', '', { transform: 'translate(12.500 -16.500) rotate(24)' }, [path('M0 0C-3-5-9-6-9.500-3.500V3.500C-9 6-3 5 0 0ZM0 0C3-5 9-6 9.500-3.500V3.500C9 6 3 5 0 0Z', '#ff3f7f', edge('#c21f5c', 1.2)), ['circle', '', { r: 2.7, fill: '#ff86b0' }]]]],
  },
  luna: {
    light: '#5a78e8', deep: '#2a2f8f', shade: '#171a57', ink: '#fff3b8', ear: '#8fa6ff', whiskers: '#a9b8ff', paws: '#5168d6', nose: '#ff9ec4', yarn: '#ffd23f', tail: { tip: '#ffe27a' }, eyes: { iris: '#ffe27a' }, isSleepy: true,
    marks: [path('M2.500-14.500A4 4 0 1 0 4.500-8.500 3.500 3.500 0 0 1 2.500-14.500Z', '#ffe27a'), star(-15, 9, 0.8, '#ffe27a'), star(14, 13, 0.62, '#ffffff'), star(-10, 15.5, 0.45, '#ffffff'), star(17, 5.5, 0.4, '#ffe27a')],
    rest: { ...ASLEEP, whites: 0, thick: 2.8, shine: 0, ...lips(2.4, 1.2, 2.4) },
  },
  patch: {
    light: '#c99a6b', deep: '#8d5a34', shade: '#5a3417', whiskers: '#ffe9cf', paws: '#f6dcb8', yarn: '#ff5148', rest: { ...SMUG },
    marks: [oval(0, 5, 10.5, 8, '#f6dcb8'), line('M-20-12.500 20-4.500', '#241a2e', 1.9)],
    face: [path('M-12-8.500Q-6.900-9.500-1.800-7-2-.500-6.900 .800-12-1-12-8.500Z', '#241a2e', { stroke: '#241a2e', 'stroke-width': 1, 'stroke-linejoin': 'round' }), line('M-9.800-5.800Q-8.800-6.800-7.400-6.600', '#6a5a7c', 1.2)],
  },
  pickle: {
    light: '#fff3dc', deep: '#ffd9a8', shade: '#c99655', whiskers: '#e0b277', paws: '#fffaf0', yarn: '#ff8a2b', rest: { cheeks: 0.8 },
    hat: [
      path('M-13.500-11.500C-14-19-7-22.500 0-22.500S14-19 13.500-11.500Q0-16.500-13.500-11.500Z', '#5fcf5a', edge('#2f9a45', 1.3)),
      ...[-6.5, 6.5].flatMap((x): Shape[] => [['circle', '', { cx: x, cy: -22.5, r: 4.4, fill: '#5fcf5a', ...edge('#2f9a45', 1.3) }], ['circle', '', { cx: x, cy: -22.8, r: 2.9, fill: '#fff' }], ['circle', '', { cx: x + 0.5, cy: -22.6, r: 1.6, fill: '#1d1433' }]]), line('M-3.500-17.500Q0-15.800 3.500-17.500', '#2b8a3f', 1.4),
    ],
  },
  crouton: {
    light: '#e6e2ee', deep: '#b3abc6', shade: '#7f769a', whiskers: '#8f86ab', paws: '#f6f3fb', yarn: '#28b7e8', rest: { ...lips(2.8, 1.4, 2.4) },
    collar: [
      path('M-14.500-16.500C-25-18-26-7-20.500-4.500V7.500Q-20.500 11.500-16.500 11.500H16.500Q20.500 11.500 20.500 7.500V-4.500C26-7 25-18 14.500-16.500Q0-19.500-14.500-16.500ZM-8-11.500H8C14-11.500 15.500-7 15.500-1.500S13 8 7 8H-7C-13 8-15.500 4-15.500-1.500S-14-11.500-8-11.500Z', '#c47a35', { 'fill-rule': 'evenodd', ...edge('#8f511c', 1.2) }),
      path('M-14-14.600C-22-15.500-23-7.500-18.400-5.600V7.300Q-18.400 9.500-16.200 9.500H16.200Q18.400 9.500 18.400 7.300V-5.600C23-7.500 22-15.500 14-14.600Q0-17.500-14-14.600ZM-8-11.500H8C14-11.500 15.500-7 15.500-1.500S13 8 7 8H-7C-13 8-15.500 4-15.500-1.500S-14-11.500-8-11.500Z', '#ffe2ae', { 'fill-rule': 'evenodd' }),
    ],
  },
  cosmo: {
    light: '#ffffff', deep: '#d3daf0', shade: '#8f9cc6', ear: '#ffb0b8', whiskers: '#b3bddd', paws: '#ff7a4f', yarn: '#19c9d6', rest: { ...lips(3, 1.2, 2.8) },
    marks: [path('M-30 11H30V24H-30Z', '#f2f5ff'), path('M-30 9.500Q0 16 30 9.500V13Q0 19.500-30 13Z', '#ff7a4f')],
    front: [oval(0, -5, 24.5, 22, '#9fd4ff', { 'fill-opacity': 0.16, stroke: '#bfe3ff', 'stroke-width': 1.8 }), line('M-18-14Q-13-21-5-23', '#ffffff', 2.6)],
  },
} satisfies Record<string, CatSpec>;

export type CatName = keyof typeof CAST;
export const CATS = Object.keys(CAST) as CatName[];

const packs = Object.fromEntries(CATS.map((name, i) => [name, makeCat(name, CAST[name], i)])) as Record<CatName, Pack>;
export const pickCat = (name: CatName | undefined): Pack => (name && Object.hasOwn(packs, name) ? packs[name] : packs.toast);
