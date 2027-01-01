// One puppet for all clouds. A cloud is colors and what it wears (see cast.ts), and its weather is the state.
// 0, 0 is the middle of the cloud. It is flat at the bottom, at y = BOTTOM.
import { edge, either } from '../edge.ts';
import { CROSS, DOT, HAPPY, WIDE, eyeStrokes, mouth } from '../face.ts';
import { TAU, blink, clamp, easeOut, round as n, shake, times, wave } from '../math.ts';
import type { Attributes, Pack, Shape, Values } from '../types.ts';

export type CloudSpec = {
  light: string;
  deep: string;
  shade: string;
  ink?: string;
  cheek?: string;
  /** What falls while it thinks: its color, and its shape if it isn't rain */
  rain?: string;
  falls?: string;
  eyes?: { gap?: number; y?: number; size?: number };
  /** The face it has when nothing happens */
  rest?: Values;
  isSleepy?: boolean;
  /** Behind it, like the sun. `spin` is the part that turns, around 0, 0 */
  back?: Shape[];
  spin?: { x: number; y: number; art: Shape[] };
  /** Hangs below it, and goes away when there is weather */
  under?: Shape[];
  marks?: Shape[];
  /** Under the face, and on its head */
  mask?: Shape[];
  hat?: Shape[];
  /** How far the hat goes down when the ears come up */
  hatSinks?: number;
};

type Lobe = readonly [ax: number, ay: number, bx: number, by: number, x: number, y: number];

const INK = '#1d1433';
const BOTTOM = 15;
const START = [-14, BOTTOM] as const;
// Five puffs, clockwise from the bottom left
const LOBES: Lobe[] = [[-24, 15.5, -28, 7, -23.5, 1], [-27, -8, -18, -15, -11, -11.5], [-8, -22, 7, -23, 10, -13], [19, -16, 26, -8, 22.5, 0.5], [28, 6, 25, 15, 15, BOTTOM]];
// The same cloud when it listens: the second and the fourth are round ears
const EARS: Lobe[] = [[-25, 15.5, -30, 1, -20.5, -7], [-32, -21, -13, -34, -7, -13.5], [-3, -15.5, 3, -15.5, 7, -13.5], [13, -34, 32, -21, 20.5, -7], [30, 1, 25, 15, 15, BOTTOM]];
const DROP = 'M0-4.400Q3.500 .200 2.500 2.200A2.800 2.800 0 0 1-2.500 2.200Q-3.500 .200 0-4.400Z';
const RAIN = [-13, 3, 12, -6, 8, -1];
const FALL = 1050; // ms from the cloud to the floor
const BOW = ['#ff5f7e', '#ff9f3a', '#ffdc4a', '#4fd98a', '#4aa8ff'];
const BOW_SIZE = 25.6;
const BAND = 3.7;
const RINGS = 5;
const SWEEP = 1500; // ms for the light to one side
const STRIKE = 170; // ms until the lightning
const DAZED = 1500; // ms that it sees stars
const AWAY: Attributes = { transform: 'scale(0)' };

const part = (value: number) => value - Math.floor(value);
const SMILE = mouth(3, 2.4);
const SMALL = mouth(1.5, 0.2, 0.4);

function outlinePath(v: Values, life: number): string {
  let [fromX, fromY] = START as readonly [number, number];
  const curves = LOBES.map((lobe, i) => {
    const [ax, ay, bx, by, x, y] = lobe.map((value, k) => value + (EARS[i][k] - value) * v.ears);
    // Every puff breathes a little after the one before it
    const grow = 1 + (i === 2 ? v.puff : 0) + wave(life - i * 520, 3100) * 0.055 * v.billow;
    const [middleX, middleY] = [(fromX + x) / 2, (fromY + y) / 2];
    const out = (toX: number, toY: number) => `${n(middleX + (toX - middleX) * grow)} ${n(middleY + (toY - middleY) * grow)}`;
    [fromX, fromY] = [x, y];
    return `C${out(ax, ay)} ${out(bx, by)} ${n(x)} ${n(y)}`;
  });
  return `M${START.join(' ')}${curves.join('')}Z`;
}

function posesOf(cloud: CloudSpec, seed: number): Pack['poses'] {
  const float = (life: number, far = 1): Values => ({ x: wave(life + seed * 700, 6100 + seed * 130) * 1.5 * far, y: wave(life + seed * 1370, 3300 + seed * 90) * 1.3 * far });
  const open = (life: number, every = 3900) => blink(life + seed * 733, every + seed * 110);

  return {
    idle: {
      still: 0,
      act: (_, life) => ({ ...float(life), ...cloud.rest, ...(cloud.isSleepy ? { squash: wave(life, 3600) * 0.03 } : { open: open(life) * (cloud.rest?.open ?? 1) }) }),
    },
    listening: {
      still: 600,
      act: (_, life) => {
        const nod = wave(life, 1500);
        return { x: 0, y: 3 + nod * 0.7, ...WIDE, ...SMALL, ears: 1, size: 0.88, tilt: 6 + nod * 2, faceX: 1.6, faceY: 0.6, open: open(life), hear: 1, brow: 0 };
      },
    },
    thinking: {
      still: 700,
      act: (_, life) => ({
        x: wave(life, 4200) * 1.2, y: -6.5 + wave(life, 2100) * 0.7, ...mouth(2.2, 0.1, 0.1), rain: 1, tilt: wave(life, 4200) * -2, faceX: 2.6 + wave(life, 3100) * 1.2, faceY: -2.2, uneven: 0.16, open: open(life, 3100), follow: 0.3, brow: 0,
        squash: wave(life, FALL / 2) * 0.012,
      }),
    },
    searching: {
      still: 560,
      act(time, life) {
        const side = Math.floor(time / SWEEP) % 2 ? -1 : 1;
        return { x: side * 5, y: -7.5 + wave(life, 1500) * 0.8, ...WIDE, ...SMALL, beam: 1, aim: side * 11, tilt: side * 5, faceX: side * 3.8, faceY: 2.8, open: time % SWEEP > SWEEP - 230 && time % SWEEP < SWEEP - 110 ? 0.08 : 1, follow: 0.15, brow: 0 };
      },
    },
    working: {
      still: 260,
      act(time, life) {
        const push = wave(time, 620);
        return { x: wave(life, 1240) * 2.6, y: -8.6 + Math.abs(push) * -1.2, squash: 0.03 - Math.abs(push) * 0.05, ...mouth(2.6, -0.4, 0.9), twist: 1, rate: 1.5, billow: 3, tilt: wave(life - 160, 1240) * 5, faceX: wave(life, 1240) * 1.4, faceY: 0.8, open: open(life, 2700) * 0.72, follow: 0.1, brow: -1 };
      },
    },
    done: {
      still: 1100,
      act(time, life) {
        const hop: Values = time < 150 ? { squash: 0.2, y: 8 } : time < 400 ? { y: -7, squash: -0.14 } : time < 540 ? { squash: 0.1 } : {};
        return { x: 0, y: 12.5 + wave(life, 1100) * 0.6, size: 0.76, ...HAPPY, thick: 3.4, shine: 0, ...mouth(3.8, 0.2, 5.6), bow: time < 150 ? 0 : 1, cheeks: 1, tilt: wave(life, 1100) * 3, squash: wave(life, 550) * 0.02, faceY: -0.4, billow: 1.6, brow: 0, ...hop };
      },
    },
    error: {
      still: 700,
      act(time, life) {
        if (time < STRIKE) return { y: -9, x: 0, gloom: 1, ...WIDE, ...SMALL, squash: -0.09, brow: 0 };
        const isDazed = time < DAZED;
        return {
          x: 0, y: -6 + (isDazed ? 0 : wave(life, 3000) * 0.8), gloom: 1, bolt: 1, billow: isDazed ? 2.4 : 1, puff: isDazed ? 0.12 : 0, follow: 0.2, cheeks: 0, shine: isDazed ? 0 : 1, brow: isDazed ? 0 : 1, faceY: isDazed ? 0 : 1.2,
          ...(isDazed ? { ...CROSS, thick: 3.4 } : { ...DOT, open: open(life, 2600) }), ...mouth(3, -2.6), squash: time < STRIKE + 110 ? 0.17 : 0.015,
        };
      },
    },
  };
}

export function makeCloud(name: string, cloud: CloudSpec, seed: number): Pack {
  const { ink = INK, cheek = '#ff7fa8', rain = either('#2f8df5', '#62b8ff'), falls = DROP, hatSinks = 5 } = cloud;
  const { gap = 6.6, y: eyeY = -1, size: eyeSize = 0.98 } = cloud.eyes ?? {};
  const sides = [{ side: -1, key: 'left' }, { side: 1, key: 'right' }];

  return {
    name,
    color: cloud.deep,
    rest: {
      x: 0, y: 0, tilt: 0, lag: 0, squash: 0, size: 1, billow: 1, ears: 0, puff: 0, faceX: 0, faceY: 0, open: 1, uneven: 0, brow: 0, shine: 1, follow: 1, cheeks: 0.8,
      rain: 0, beam: 0, aim: 0, twist: 0, bow: 0, bolt: 0, gloom: 0, hear: 0, ...DOT, ...SMILE,
    },
    feel: {
      other: [4.4, 0.66], x: [1.5, 0.62], y: [2.6, 0.44], tilt: [1.8, 0.4], lag: [1.6, 0.24], squash: [3.4, 0.26], size: [2.6, 0.5], open: [11, 0.95], shine: [7, 1], cheeks: [2.4, 1], follow: [3, 1], billow: [1.4, 1],
      ears: [3, 0.34], puff: [2.4, 0.3],
      rain: [2, 1], beam: [2.4, 0.6], aim: [1.2, 0.6], twist: [2, 0.5], bow: [0.9, 0.92], bolt: [6, 0.4], gloom: [3, 1], hear: [3, 0.8], brow: [4, 0.6],
    },
    poses: Object.fromEntries(Object.entries(posesOf(cloud, seed)).map(([state, { still, act }]) => [state, {
      still,
      act(time: number, life: number, look: { x: number; y: number }) {
        const pose = act(time, life, look);
        return { ...pose, lag: (pose.tilt ?? 0) * 1.4 + (pose.x ?? 0) };
      },
    }])) as unknown as Pack['poses'],

    shapes(id) {
      const line: Attributes = { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
      const radius = (i: number) => BOW_SIZE - i * BAND;
      return [
        ['defs', '', {}, [
          ['radialGradient', '', { id: `${id}air`, gradientUnits: 'userSpaceOnUse', cx: -10, cy: -14, r: 42 }, [['stop', '', { 'stop-color': cloud.light }], ['stop', '', { offset: 1, 'stop-color': cloud.deep }]]],
          ['linearGradient', '', { id: `${id}light`, x1: 0, y1: 0, x2: 0, y2: 1 }, [['stop', '', { 'stop-color': '#fff0a3' }], ['stop', '', { offset: 1, 'stop-color': '#ffd95c', 'stop-opacity': 0.68 }]]],
          // Three times the same path, because copies with <use> are built again in every frame
          ['clipPath', '', { id: `${id}inside` }, [['path', 'inside']]],
        ]],
        ['g', 'bow', { ...line, 'stroke-linecap': 'butt', 'stroke-width': BAND + 0.2 }, [
          ...BOW.map((color, i): Shape => ['path', `bow${i}`, { d: `M${n(-radius(i))} 16V9A${n(radius(i))} ${n(radius(i))} 0 0 1 ${n(radius(i))} 9V16`, stroke: color, pathLength: 1 }]),
          ...sides.map(({ side, key }): Shape => ['g', `${key}Foot`, { fill: cloud.light, stroke: 'none' }, [['path', '', { d: 'M-6.500 4.500A3.600 3.600 0 0 1-6.200-2.600 4.800 4.800 0 0 1 2.600-4.200 4.300 4.300 0 0 1 6.500 4.500Z', transform: `scale(${side} 1)`, ...edge(cloud.shade, 1.4) }]]]),
        ]],
        ['path', 'beam', { fill: `url(#${id}light)` }], ['ellipse', 'pool', { rx: 12, ry: 2.6, fill: '#ffe27a' }],
        ['g', 'twist', {}, times(RINGS, (i): Shape => ['g', `ring${i}`, {}, [
          ['ellipse', '', { rx: 15 - i * 2.8, ry: 3.6 - i * 0.26, fill: i % 2 ? cloud.shade : cloud.deep, ...edge(cloud.shade, 1.2) }], ['ellipse', `gust${i}`, { cy: 0.5, ry: 1.1, fill: '#fff', 'fill-opacity': 0.85 }],
        ]])],
        ['g', '', { fill: rain }, times(RAIN.length, (i): Shape => ['g', `drop${i}`, {}, [['path', '', { d: falls }]]])],
        ['g', 'bolt', {}, [['path', '', { d: 'M2-10-8 3.500H-1.500L-4.500 14 7.500-1.500H1L6-10Z', fill: '#ffd93b', stroke: either('#e09a00', '#ffd93b'), 'stroke-width': 1.8, 'stroke-linejoin': 'round' }]]],
        ['g', 'cloud', {}, [
          ...(cloud.back || cloud.spin ? [['g', 'back', {}, [...(cloud.spin ? [['g', '', { transform: `translate(${cloud.spin.x} ${cloud.spin.y})` }, [['g', 'spin', {}, cloud.spin.art]]] as Shape] : []), ...(cloud.back ?? [])]] as Shape] : []),
          ...(cloud.under ? [['g', 'under', {}, cloud.under] as Shape] : []),
          ['path', 'outline', { fill: cloud.shade, ...edge(cloud.shade) }],
          ['g', '', { 'clip-path': `url(#${id}inside)` }, [
            ['path', 'air', { fill: `url(#${id}air)`, transform: 'translate(-2 -1.500)' }],
            ...(cloud.marks ?? []),
            ['rect', 'gloom', { x: -34, y: -34, width: 68, height: 52, fill: '#3b4260' }], ['rect', 'flash', { x: -34, y: -34, width: 68, height: 52, fill: '#fff6cf' }],
          ]],
          ['g', 'face', {}, [
            ...(cloud.mask ?? []),
            ['g', 'cheeks', { fill: cheek }, [-1, 1].map((side): Shape => ['ellipse', '', { cx: side * 12, cy: 5, rx: 2.7, ry: 1.7 }])],
            ...sides.map(({ key }): Shape => ['g', key, { ...line, stroke: ink }, [['path', `${key}A`], ['path', `${key}B`], ['circle', `${key}Shine`, { cy: -2.300, r: 1.300, fill: '#fff', stroke: 'none' }]]]),
            ['g', '', { ...line, stroke: ink, 'stroke-width': 1.9 }, sides.map(({ key }): Shape => ['path', `${key}Brow`, { d: 'M2.800 1.100-2.400-1.100' }])],
            ['path', 'mouth', { fill: ink, stroke: ink, 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }], ['ellipse', 'tongue', { rx: 1.900, ry: 1.300, fill: '#ff7fa8' }],
          ]],
          ...(cloud.hat ? [['g', 'hat', {}, cloud.hat] as Shape] : []),
        ]],
        ['g', '', { ...line, stroke: either(cloud.shade, cloud.light), 'stroke-width': 2.4 }, times(2, (i): Shape => ['path', `sound${i}`, { d: i ? 'M0-6.500Q5.200 0 0 6.500' : 'M0-3.600Q3.200 0 0 3.600' }])],
        ['g', '', { fill: '#ffd23f', ...edge('#e09a00', 0.8) }, times(3, (i): Shape => ['path', `spark${i}`, { d: 'M0-4.600Q.700-.700 4.600 0 .700.700 0 4.600-.700.700-4.600 0-.700-.700 0-4.600Z' }])],
      ];
    },

    frame(v, { state, time, life, phase }) {
      const own = life + seed * 517;
      const wow = clamp(v.wow);
      const high = clamp(1 - v.squash - v.press + wow * 0.06, 0.62, 1.4);
      const strike = state === 'error' ? time - STRIKE : -1;
      const x = 32 + v.x + v.gazeX * 1.2 + (strike > 0 ? shake(strike, 4.5) : 0);
      const y = 33 + v.y + v.gazeY * 0.8;
      const [strokeA, strokeB] = eyeStrokes(v);
      const [lookX, lookY] = [v.faceX + v.gazeX * v.follow * 3.6, v.faceY + v.gazeY * v.follow * 2.6];
      const lower = v.lower + wow * 2.2;
      const floor = Math.min(64 - 4 - y, 30);
      const weather = clamp(v.rain + v.beam + v.twist + v.bow + v.bolt);
      const bow = clamp(v.bow);
      const outline = { d: outlinePath({ ...v, ears: v.ears + wow * 0.25 }, own) };
      const [lit, ground, spot] = [clamp(v.beam), 59, x + v.aim];

      const eye = ({ side, key }: { side: number; key: string }) => {
        const size = eyeSize * (1 + wow * 0.14 - (side < 0 ? v.uneven : -v.uneven * 0.3));
        return {
          [key]: { transform: `translate(${n(side * gap)} ${n(eyeY)}) scale(${n(-side * size)} ${n(v.open * size)})`, 'stroke-width': n(v.thick) },
          [`${key}A`]: { d: strokeA }, [`${key}B`]: { d: strokeB }, [`${key}Shine`]: { opacity: n(clamp(v.shine)), cx: side > 0 ? -1 : 1 },
          [`${key}Brow`]: { transform: `translate(${n(side * (gap + 0.4))} ${n(eyeY - 6.4)}) scale(${side} ${n(v.brow)})`, opacity: n(clamp(Math.abs(v.brow))) },
          [`${key}Foot`]: bow < 0.02 ? AWAY : { transform: `translate(${n(side * 19.600)} 14.500) scale(${n(clamp(side < 0 ? bow * 5 : bow * 6 - 4.9))})` },
        };
      };

      return {
        cloud: { transform: `translate(${n(x)} ${n(y)}) rotate(${n(v.tilt + v.gazeX * 2)}) translate(0 ${BOTTOM}) scale(${n(v.size / high)} ${n(v.size * high)}) translate(0 ${-BOTTOM})` },
        outline, air: outline, inside: outline,
        face: { transform: `translate(${n(lookX)} ${n(lookY)})` },
        cheeks: { opacity: n(clamp(v.cheeks) * 0.6) },
        gloom: { opacity: n(clamp(v.gloom) * 0.56) }, flash: { opacity: strike > 0 ? n(Math.exp(-strike / 120)) : 0 },
        ...Object.assign({}, ...sides.map(eye)),
        mouth: { d: `M${n(-v.mouthWide)} 5.500Q0 ${n(5.5 + v.upper * 1.4)} ${n(v.mouthWide)} 5.500Q0 ${n(5.5 + lower * 1.4)} ${n(-v.mouthWide)} 5.500Z` },
        tongue: { transform: `translate(0 ${n(5.1 + lower * 0.7)}) scale(${n(clamp((lower - v.upper - 2.4) / 2.4))})` },
        ...(cloud.back || cloud.spin ? { back: { transform: `rotate(${n((v.lag - v.tilt * 1.4 - v.x) * 0.8)} 0 0) translate(0 ${n(wave(own, 2900) * 0.7 - wow * 1.5)})` } } : {}),
        ...(cloud.spin ? { spin: { transform: `rotate(${n(own / 60)})` } } : {}),
        ...(cloud.under ? { under: { transform: `translate(0 ${n(10 + wave(own, 2300) * 0.5)}) scale(${n(1 - weather)}) translate(0 -10)` } } : {}),
        ...(cloud.hat ? { hat: { transform: `translate(0 ${n(v.ears * hatSinks - v.puff * 5 + clamp(-v.squash * 8, -1, 2.5))}) rotate(${n((v.lag - v.tilt * 1.4 - v.x) * 0.7)} 0 -14)` } } : {}),
        ...Object.fromEntries(RAIN.map((at, i) => {
          const far = part(life / FALL + i * 0.37);
          const gone = clamp((far - 0.86) / 0.14);
          const size = clamp(v.rain) * Math.min(1, far * 6) * (i > 3 ? 0.72 : 1);
          return [`drop${i}`, v.rain < 0.01 ? AWAY : { transform: `translate(${n(x + at)} ${n(y + 11 + far ** 1.7 * (floor - 12))}) scale(${n(size * (1 - gone))})` }];
        })),
        beam: { d: v.beam < 0.01 ? 'M0 0' : `M${n(x - 5)} ${n(y + 12)}H${n(x + 5)}L${n(spot + 12 * lit)} ${ground}H${n(spot - 12 * lit)}Z`, opacity: n(lit) },
        pool: v.beam < 0.01 ? AWAY : { transform: `translate(${n(spot)} ${ground}) scale(${n(lit)})` },
        twist: v.twist < 0.01 ? AWAY : { transform: `translate(${n(x)} ${n(y + 14)}) scale(${n(clamp(v.twist, 0, 1.1))})` },
        ...(v.twist < 0.01 ? {} : Object.fromEntries(times(RINGS, (i) => [`ring${i}`, { transform: `translate(${n(wave(life - i * 130, 620) * (0.8 + i * 0.75))} ${n(i * 4.4)})` }]))),
        ...(v.twist < 0.01 ? {} : Object.fromEntries(times(RINGS, (i) => {
          // A gust runs around the front of every ring, and then behind it
          const turn = (phase + i * 0.21) * TAU;
          const wide = 15 - i * 2.8;
          return [`gust${i}`, { cx: n(-Math.cos(turn) * wide * 0.66), rx: n(Math.max(0, Math.sin(turn)) * wide * 0.3) }];
        }))),
        bow: v.bow < 0.01 ? AWAY : { transform: 'translate(32 36)' },
        ...Object.fromEntries(BOW.map((_, i) => [`bow${i}`, { 'stroke-dasharray': `${n(clamp(bow * 1.25 - i * 0.06))} 2` }])),
        bolt: v.bolt < 0.01 ? AWAY : { transform: `translate(${n(x + 1)} ${n(y + 12)}) rotate(${n(wave(life, 900) * 2)}) scale(${n(clamp(v.bolt, 0, 1.25))}) translate(0 7)` },
        ...Object.fromEntries(times(2, (i) => {
          const beat = 0.5 + 0.5 * Math.sin((life / 760) * TAU - i * 1.4);
          return [`sound${i}`, v.hear < 0.01 ? AWAY : { transform: `translate(${n(x + 24.5 + i * 3.4 + beat)} ${n(y - 13)}) rotate(-24) scale(${n(Math.max(0, v.hear))})`, opacity: n(0.35 + beat * 0.65) }];
        })),
        ...Object.fromEntries(times(3, (i) => {
          const age = time - 620 - i * 230;
          const beat = state === 'done' && age > 0 ? Math.sin(part(age / 1500) * Math.PI) : 0;
          return [`spark${i}`, { transform: `translate(${[7, 56, 32][i]} ${[13, 11, 6][i]}) rotate(${n(easeOut(beat) * 40)}) scale(${n(beat * [0.95, 1.1, 0.7][i])})` }];
        })),
      };
    },
  };
}
