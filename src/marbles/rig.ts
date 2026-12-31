// One puppet for all marbles: a glass ball with soft colors inside it, and a face.
// Everything it does happens in the glass. 0, 0 is the middle of the ball.
import { edge } from '../edge.ts';
import { TAU, blink, clamp, easeOut, round as n, shake, times, wave } from '../math.ts';
import type { Attributes, Pack, Shape, Values } from '../types.ts';

export type MarbleSpec = {
  /** The color under everything */
  base: string;
  /** Soft spots that drift around, from the back to the front */
  spots: readonly [string, string, string, string];
  /** Eyes and mouth. A very dark version of its own color looks best */
  ink: string;
  cheeks?: string;
  /** Only for a marble that is almost white: the color of the three lights it thinks with */
  lights?: string;
  /** With a pupil, the eyes are white. An iris goes around the pupil */
  eyes?: { count?: 1 | 2; gap?: number; y?: number; size?: number; pupil?: number; iris?: string };
  mouthY?: number;
  /** The face it has when nothing happens */
  rest?: Values;
  hasTeeth?: boolean;
  isSleepy?: boolean;
};

const RADIUS = 24.5;
const FAR = RADIUS * 1.04; // a little outside the edge, so no gap shows
const POINTS = 22;
const BITS = 8;
const LIGHTS = 3;
const STRIPES = 8; // around the whole ball, so you see half of them
const LOOK_TIME = 2400; // ms to look at both sides
const THINK_TIME = 1500; // ms for one wave through the lights
const TURN_TIME = 2600; // ms for the ball to turn once while it works
const STEP_TIME = 325; // ms between two hops while it works
/** Where every spot starts (turns), how far it is from the middle, how big it is, and how fast it goes around. */
const SPOTS = [[0.62, 13, 27, 1], [0.12, 15, 25, -0.7], [0.88, 16, 22, 1.35], [0.38, 17, 19, -1.1]] as const;

/**
 * An eye is one shape with two corners. `top` and `bottom` say how far its edges bulge up and down,
 * so it can be round, half shut, a smile or a line, and turn into any other without a jump.
 */
const eyeOf = (wide: number, top: number, bottom: number, more: Values = {}): Values => ({ eyeWide: wide, top, bottom, slant: 0, lift: 0, ...more });
export const ROUND = eyeOf(3.3, 4.4, 4.4);
export const BIG = eyeOf(3.7, 4.9, 4.9);
export const LAZY = eyeOf(3.9, 0.5, 4.2, { lift: -1 });
export const SMILING = eyeOf(4, 4.2, -2.9, { lift: 1.8 });
export const SHUT = eyeOf(4, -2, 3.1, { lift: -0.6 });
/** wide, the curve of the upper lip, the curve of the lower lip */
export const lips = (wide: number, upper: number, lower = upper): Values => ({ mouthWide: wide, upper, lower, cat: 0, skew: 0, mouthX: 0 });

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;

function posesOf(marble: MarbleSpec, seed: number): Pack['poses'] {
  const own = (life: number) => life + seed * 1370;
  const open = (life: number, every = 3700) => blink(life + seed * 733, every + seed * 110);
  /** Rolls over the floor, so it turns as far as it goes */
  const roll = (x: number): Values => ({ x, tilt: (x / RADIUS) * 57.3 });
  /** How loud somebody talks, like words with short breaks */
  const voice = (life: number) => clamp(0.25 + Math.abs(wave(life, 540) * wave(life, 1310)) + 0.35 * wave(life, 2900));

  return {
    // Rolls a little to one side, and back
    idle: {
      still: 0,
      act: (_, life) => ({ ...roll(wave(own(life), 5200 + seed * 170) * 3), ...marble.rest, ...(marble.isSleepy ? { squash: wave(life, 3600) * 0.04 } : { open: open(life) }) }),
    },
    // Its edge moves with the voice, like a sound wave
    listening: {
      still: 500,
      act: (_, life) => ({ ...BIG, ...lips(2, 1.7), tilt: 8 + wave(life, 2600) * 3, lookX: 0.35, faceX: 2, open: open(life), size: 0.9, voice: 0.3 + voice(life) * 0.7, hear: 1, rate: 0.2 + voice(life) * 0.3 }),
    },
    // Three lights wave inside the glass, and its eyes go along with them
    thinking: {
      still: 560,
      act(_, life) {
        const side = Math.sin((lightAt(life) - 0.5) * Math.PI);
        return { ...ROUND, ...lips(2, 0.5), mouthX: 1.6, skew: 0.7, faceX: side * 1.6, faceY: 5.5, lookX: side, lookY: -1, uneven: 0.08, tilt: side * 3.5, open: open(life, 3000), think: 1, spread: 0.85, rate: 0.3, follow: 0.2 };
      },
    },
    // Looks to one side, then turns all the way around to look at the other
    searching: {
      still: 400,
      act(time) {
        const isBack = Math.floor(time / LOOK_TIME) % 2 === 1;
        const isTurning = time % LOOK_TIME > LOOK_TIME * 0.55;
        const side = isBack !== isTurning ? -1 : 1;
        return { ...BIG, ...lips(1.5, -1.3, 1.5), faceX: side * 7, lookX: side, spin: isBack !== isTurning ? 1 : 0, squash: isTurning ? -0.03 : 0.02, rate: 0.3, follow: 0.1 };
      },
    },
    // Turns like a beach ball, leans in and hops with every step
    working: {
      still: 0,
      act(_, life) {
        const hop = Math.abs(Math.sin((life / STEP_TIME) * Math.PI));
        return { ...eyeOf(3.4, 2.3, 3.8), slant: 1.1, ...lips(2.3, -0.9, 0.9), faceX: 3, faceY: 1, lookX: 0.6, lookY: 0.2, x: 1.5, y: 1 - hop * 2.6, squash: 0.05 - hop * 0.08, tilt: 9 + wave(life, STEP_TIME * 2) * 2, open: open(life, 2500), work: 1, follow: 0.2 };
      },
    },
    // Jumps, and flips over in the air
    done: {
      still: 620,
      act(time, life) {
        const jump: Values = time < 130 ? { squash: 0.2, y: 5, flip: 0 } : time < 480 ? { y: -13, squash: -0.1 } : {};
        return { ...SMILING, ...lips(5, 0.4, 10.5), cheeks: 1, y: -Math.abs(wave(life, 1300)) * 3, tilt: wave(life, 1300) * 7, flip: 1, spread: 1.15, rate: 0.35, ...jump };
      },
    },
    // Falls, cracks and loses its color
    error: {
      still: 1300,
      act: (_, life) => ({ ...(marble.eyes?.pupil ? { ...ROUND, eyeWide: 4 } : { ...eyeOf(3.3, 2, 3.9), slant: -1.7 }), ...lips(3.2, -3), cheeks: 0, ...roll(-3 + wave(life, 3200) * 0.8), y: 4, faceY: 2, lookY: 0.6, open: marble.eyes?.pupil ? 1 : open(life), crack: 1, drain: 1, rate: 0.03, follow: 0.2 }),
    },
  };
}

/** Where the wave through the lights is: 0 is the first light, 1 the last. */
const lightAt = (life: number) => clamp(((life / THINK_TIME) % 1) * 1.7 - 0.2);

/** One stripe of a ball that turns, from pole to pole. `from` and `to` are where its sides are, in radians from the front. */
function stripe(from: number, to: number) {
  const [left, right] = [from, to].map((angle) => Math.sin(clamp(angle, -Math.PI / 2, Math.PI / 2)) * FAR);
  if (right - left < 0.1) return '';
  const side = (x: number, isDown: boolean) => `A${n(Math.abs(x))} ${n(FAR)} 0 0 ${x > 0 === isDown ? 1 : 0} 0 ${n(isDown ? FAR : -FAR)}`;
  return `M0 ${n(-FAR)}${side(right, true)}${side(left, false)}Z`;
}

/** A circle with waves in its edge. */
function outline(high: number, life: number) {
  const edge = times(POINTS, (i) => {
    const angle = (i / POINTS) * TAU;
    const far = RADIUS * (1 + high * (0.045 * Math.sin(angle * 4 + life / 190) + 0.045 * Math.sin(angle * 6 - life / 150) + 0.03 * Math.sin(angle * 3 - life / 260)));
    return [Math.cos(angle) * far, Math.sin(angle) * far];
  });
  const at = (i: number) => edge[(i + POINTS) % POINTS];
  return `M${n(at(0)[0])} ${n(at(0)[1])}${edge.map((_, i) => {
    const [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return `C${n(q[0] + (r[0] - p[0]) / 6)} ${n(q[1] + (r[1] - p[1]) / 6)} ${n(r[0] - (s[0] - q[0]) / 6)} ${n(r[1] - (s[1] - q[1]) / 6)} ${n(r[0])} ${n(r[1])}`;
  }).join('')}Z`;
}

const CIRCLE = outline(0, 0);

export function makeMarble(name: string, marble: MarbleSpec, seed: number): Pack {
  const { count = 2, gap = 8, y: eyeY = -1, size: eyeSize = 1, pupil = 0, iris } = marble.eyes ?? {};
  const { base, spots, ink, lights = '#ffffff' } = marble;
  const isAlmostWhite = Boolean(marble.lights);
  const mouthY = marble.mouthY ?? 6.5;
  const eyes = (count === 1 ? [0] : [-1, 1]).map((side) => ({ side, key: side > 0 ? 'right' : 'left' }));
  const inkChannels = channels(ink);
  const isPale = ink === '#ffffff';

  return {
    name,
    color: base,
    rest: {
      x: 0, y: 0, tilt: 0, squash: 0, size: 1, faceX: 0, faceY: 0, lookX: 0, lookY: 0, open: 1, uneven: 0, wink: 0, blep: 0, follow: 1, cheeks: 0.6,
      spin: 0, flip: 0, crack: 0, drain: 0, hear: 0, voice: 0, think: 0, work: 0, spread: 1, ...ROUND, ...lips(3.2, 2.8), rate: 0.07,
    },
    feel: {
      other: [4.2, 0.7], x: [2.2, 0.5], y: [3.9, 0.42], spin: [1.5, 0.62], flip: [1.9, 0.75], crack: [2.4, 0.9], tilt: [2.1, 0.45], squash: [4, 0.42], size: [3.2, 0.5], open: [11, 0.95],
      faceX: [2.4, 0.62], faceY: [2.6, 0.62], lookX: [4, 0.8], lookY: [4, 0.8], cheeks: [2.4, 1], follow: [3, 1], hear: [2.6, 0.9], voice: [5, 0.7], think: [2.6, 0.7], work: [2.2, 1], drain: [1.1, 1], spread: [1.4, 0.5], rate: [1.5, 1],
    },
    poses: posesOf(marble, seed),

    shapes(id) {
      const line: Attributes = { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
      const stops = (color: string, all: readonly (readonly [offset: number, opacity: number])[]) => all.map(([offset, opacity]): Shape => ['stop', '', { offset, 'stop-color': color, 'stop-opacity': opacity }]);
      const fade = (key: string, color: string, all: readonly (readonly [number, number])[], more: Attributes = {}): Shape => ['radialGradient', '', { id: `${id}${key}`, ...more }, stops(color, all)];
      const blend = (key: string, from: string, to: string): Shape => ['linearGradient', '', { id: `${id}${key}`, gradientUnits: 'userSpaceOnUse', x1: -14, y1: -22, x2: 12, y2: 24 }, [['stop', '', { 'stop-color': from }], ['stop', '', { offset: 1, 'stop-color': to }]]];
      const all: Attributes = { r: RADIUS * 1.2 };
      return [
        ['defs', '', {}, [
          // These fall off like a blur, without the cost of one
          ...spots.map((color, i) => fade(`spot${i}`, color, [[0, 1], [0.3, 0.86], [0.55, 0.48], [0.78, 0.15], [1, 0]])),
          fade('glow', isAlmostWhite ? spots[0] : base, [[0.55, 0.75], [0.72, 0.34], [0.86, 0.1], [1, 0]]),
          fade('light', '#fff', [[0, 0.62], [0.45, 0.2], [1, 0]]),
          fade('edge', spots[0], [[0.76, 0], [0.92, 0.3], [1, 0.85]], { cx: 0.43, cy: 0.41, r: 0.6 }),
          fade('lamp', lights, [[0, 1], [0.42, 1], [0.5, 0.5], [1, 0]]),
          ...times(STRIPES / 2, (i) => blend(`stripe${i}`, [spots[1], base, spots[3], spots[0]][i], [spots[3], spots[0], spots[2], spots[2]][i])),
          ['clipPath', '', { id: `${id}ball` }, [['path', 'ballClip']]],
          ['clipPath', '', { id: `${id}mouth` }, [['path', 'mouthClip']]],
          ...(pupil ? eyes.map(({ key }): Shape => ['clipPath', '', { id: `${id}${key}` }, [['path', `${key}Clip`]]]) : []),
        ]],
        ['circle', 'glow', { fill: `url(#${id}glow)` }],
        ['g', 'marble', {}, [
          ['g', '', { 'clip-path': `url(#${id}ball)` }, [
            ['circle', '', { ...all, fill: base }],
            ...spots.map((_, i): Shape => ['circle', `spot${i}`, { r: SPOTS[i][2], fill: `url(#${id}spot${i})` }]),
            ['g', 'stripes', {}, times(STRIPES, (i): Shape => ['path', `stripe${i}`, { fill: `url(#${id}stripe${i % (STRIPES / 2)})` }])],
            ['circle', 'drain', { ...all, fill: '#77748c' }],
            ['path', 'edge', { fill: `url(#${id}edge)`, opacity: 0.55, ...(isAlmostWhite ? edge(spots[0], 2.4) : {}) }],
            ['ellipse', 'light', { rx: 17, ry: 12, fill: `url(#${id}light)` }],
            ...times(LIGHTS, (i): Shape => ['circle', `lamp${i}`, { fill: `url(#${id}lamp)` }]),
            ['path', 'crack', { ...line, stroke: ink, 'stroke-width': 1.7, pathLength: 1, d: 'M-5-25L-1.500-19-6.500-14.500-1-10.500-3-7' }],
          ]],
          ['g', 'face', {}, [
            ...(marble.cheeks ? [['g', 'cheeks', { fill: marble.cheeks }, [-1, 1].map((side): Shape => ['ellipse', '', { cx: n(side * (gap + 4.2)), cy: eyeY + 6.6, rx: 3, ry: 1.9 }])] as Shape] : []),
            ...eyes.map(({ key }): Shape => ['g', key, {}, [
              ['path', `${key}Eye`, { 'stroke-width': 1.7, 'stroke-linejoin': 'round' }],
              ...(pupil ? [['g', '', { 'clip-path': `url(#${id}${key})` }, [['g', `${key}Look`, {}, [
                ...(iris ? [['circle', '', { r: n(pupil * 1.65), fill: iris }] as Shape] : []), ['circle', '', { r: pupil, fill: ink }], ['circle', '', { cx: n(pupil * 0.36), cy: n(-pupil * 0.4), r: n(pupil * 0.36), fill: '#fff' }],
              ]], ['path', `${key}Dizzy`, { ...line, stroke: ink, 'stroke-width': 1.05, d: 'M0 0C.5-.8 1.6-.1 1.2.9.7 2-1.200 1.900-1.700.500-2.300-1.400-.700-2.900 1-2.700 3.100-2.400 3.800.200 2.900 2' }]]] as Shape] : []),
              ...(!pupil && !isPale ? [['circle', `${key}Glint`, { fill: '#fff' }], ['circle', `${key}Spark`, { fill: '#fff', opacity: 0.75 }]] as Shape[] : []),
            ]]),
            ['g', 'mouth', {}, [
              ['rect', 'blep', { x: -2.3, width: 4.6, height: 5.4, rx: 2.3, fill: '#ff5f86' }],
              ['path', 'lips', { fill: ink, stroke: ink, 'stroke-width': 2, 'stroke-linejoin': 'round' }],
              ['g', '', { 'clip-path': `url(#${id}mouth)` }, [
                ['ellipse', 'tongue', { rx: 3.6, ry: 2.6, fill: isPale ? spots[0] : '#ff5f86' }],
                ...(marble.hasTeeth ? [['rect', 'teeth', { x: -9, width: 18, height: 3, fill: '#fff' }] as Shape] : []),
              ]],
            ]],
          ]],
        ]],
        ['g', '', { ...line, 'stroke-width': 2.4 }, times(BITS, (i): Shape => ['path', `bit${i}`, { stroke: spots[(i % 3) + 1] }])],
      ];
    },

    frame(v, { state, time, life, phase }) {
      const wow = clamp(v.wow);
      const high = clamp(1 - v.squash - v.press + wow * 0.05, 0.66, 1.35);
      const size = Math.max(0.5, v.size);
      const x = 32 + v.x + v.gazeX * 0.8 + (state === 'error' ? shake(time, 6) : 0);
      // It squashes onto the floor, not into its own middle
      const y = 32 + v.y + v.gazeY * 0.8 + (1 - high) * RADIUS * 0.55;
      const [gazeX, gazeY] = [v.gazeX * v.follow, v.gazeY * v.follow];
      // The face slides over a ball, so it gets narrower near the side. Turned away, it has none
      const [faceX, faceY] = [v.faceX + gazeX * (pupil ? 2.5 : 5), v.faceY + gazeY * (pupil ? 2 : 4)];
      const away = Math.max(0, Math.cos(v.spin * TAU));
      const turn = phase + seed * 0.21;
      const voice = clamp(v.voice);
      const ball = voice < 0.01 ? CIRCLE : outline(voice, life);
      const hear = clamp(v.hear);

      const eye = ({ side, key }: { side: number; key: string }) => {
        const wink = side < 0 ? clamp(v.wink) : 0;
        const pick = (value: string) => lerp(v[value], SMILING[value], wink);
        const [wide, lift, slant] = [pick('eyeWide'), pick('lift'), pick('slant') * (side || -0.6)];
        const lid = lerp(v.open * (1 + wow * 0.12), 1, wink);
        const [top, bottom] = [pick('top') * lid, pick('bottom') * lid];
        // The slant is where the inner corner goes: down looks angry, up looks sad
        const [left, right] = [lift + slant, lift - slant];
        const d = `M${n(-wide)} ${n(left)}C${n(-wide)} ${n(left - top * 1.33)} ${n(wide)} ${n(right - top * 1.33)} ${n(wide)} ${n(right)}C${n(wide)} ${n(right + bottom * 1.33)} ${n(-wide)} ${n(left + bottom * 1.33)} ${n(-wide)} ${n(left)}Z`;
        const tall = top + bottom;
        const middle = lift + (bottom - top) / 2;
        const isOpen = clamp((tall - 2.2) / 2.4);
        // White around a pupil. Shut, it is only a line, and a line has the color of the mouth
        const color = pupil ? `rgb(${inkChannels.map((value) => Math.round(lerp(value, 255, isOpen))).join(' ')})` : ink;
        const [lookX, lookY] = [clamp(v.lookX + gazeX * 0.9, -1, 1), clamp(v.lookY + gazeY * 0.9, -1, 1)];
        const glint = isOpen * clamp(tall / 8);
        return {
          [key]: { transform: `translate(${n(side * gap)} ${n(eyeY)}) scale(${n(eyeSize * (1 + side * v.uneven + wow * 0.1))})` },
          [`${key}Eye`]: { d, fill: color, stroke: color }, [`${key}Clip`]: { d },
          // Dizzy after the fall
          [`${key}Dizzy`]: { opacity: n(clamp(v.crack * 1.5) * isOpen), transform: `translate(0 ${n(middle)}) rotate(${n(side < 0 ? -life / 7 : life / 7)})` },
          [`${key}Look`]: { opacity: n(isOpen * clamp(1 - v.crack * 1.5)), transform: `translate(${n(lookX * wide * 0.45)} ${n(middle + lookY * tall * 0.17)})` },
          [`${key}Glint`]: { cx: n(1.1 + lookX * 0.6), cy: n(middle - tall * 0.17 + lookY * 0.5), r: n(1.6 * glint) },
          [`${key}Spark`]: { cx: n(-1.2 + lookX * 0.6), cy: n(middle + tall * 0.2 + lookY * 0.5), r: n(0.8 * glint) },
        };
      };

      // Two curves for every lip, so the middle can go up for a cat mouth
      const [wide, half] = [v.mouthWide, v.mouthWide / 2];
      const [upper, lower] = [v.upper / 2 - wow, v.lower / 2 + wow * 3.5];
      const mouth = `M${n(-wide)} ${n(v.skew)}Q${n(-half)} ${n(upper + v.cat)} 0 ${n(upper - v.cat)}Q${n(half)} ${n(upper + v.cat)} ${n(wide)} ${n(-v.skew)}Q${n(half)} ${n(lower + v.cat)} 0 ${n(lower - v.cat)}Q${n(-half)} ${n(lower + v.cat)} ${n(-wide)} ${n(v.skew)}Z`;
      const gape = clamp((lower - upper - 2) / 1.4);

      return {
        marble: { transform: `translate(${n(x)} ${n(y)}) rotate(${n(v.tilt + v.flip * 360)}) scale(${n(size / high)} ${n(size * high)})` },
        ballClip: { d: ball }, edge: { d: ball },
        // Louder is brighter
        glow: hear < 0.01 ? { r: 0 } : { cx: n(x), cy: n(y), r: n(size * hear * (31 + voice * 10)), opacity: n(clamp(0.35 + voice * 0.65)) },
        ...Object.fromEntries(SPOTS.map(([start, far, , speed], i) => {
          const at = (start + turn * speed) * TAU;
          return [`spot${i}`, { cx: n(Math.cos(at) * far * v.spread + v.gazeX * 4), cy: n(Math.sin(at) * far * v.spread + v.gazeY * 4) }];
        })),
        ...(v.work < 0.01 ? { stripes: { opacity: 0 } } : {
          stripes: { opacity: n(clamp(v.work) * 0.86), transform: 'rotate(12)' },
          ...Object.fromEntries(times(STRIPES, (i) => {
            const wide = TAU / STRIPES;
            const middle = ((life / TURN_TIME + i / STRIPES) % 1) * TAU - Math.PI;
            return [`stripe${i}`, { d: stripe(middle - wide / 2, middle + wide / 2) }];
          })),
        }),
        ...Object.fromEntries(times(LIGHTS, (i) => {
          const near = Math.max(0, 1 - Math.abs(lightAt(life) * (LIGHTS - 1) - i));
          return [`lamp${i}`, v.think < 0.01 ? { r: 0 } : { cx: n((i - 1) * 10), cy: n(-14 + Math.abs(i - 1) * 2.4 - near * 1.6), r: n(Math.max(0, v.think) * (5.8 + near * 3.4)), opacity: n(0.6 + near * 0.4) }];
        })),
        drain: { opacity: n(clamp(v.drain) * 0.72) },
        light: { cx: n(-7 + v.gazeX * 4), cy: n(-14 + v.gazeY * 3), opacity: n(1 - clamp(v.drain) * 0.5 - clamp(v.think) * 0.75) },
        crack: { opacity: n(clamp(v.crack * 4)), 'stroke-dasharray': `${n(clamp(v.crack))} 2` },
        face: { transform: `translate(${n(faceX * away + Math.sin(v.spin * TAU) * 20)} ${n(faceY)}) scale(${n(away * (1 - Math.min(0.22, Math.abs(faceX) * 0.016)))} 1)` },
        cheeks: { opacity: n(clamp(v.cheeks) * 0.75) },
        ...Object.assign({}, ...eyes.map(eye)),
        mouth: { transform: `translate(${n(v.mouthX)} ${n(mouthY)})` },
        lips: { d: mouth }, mouthClip: { d: mouth },
        blep: { y: n(upper * 0.6), transform: `scale(1 ${n(clamp(v.blep, 0, 1.2))})` },
        tongue: { cy: n(lower + 0.7), opacity: n(gape) },
        teeth: { y: n(Math.min(0, upper) - 0.9), opacity: n(gape) },
        ...Object.fromEntries(times(BITS, (i) => {
          const far = state === 'done' ? clamp((time - 170 - (i % 2) * 50) / 700) : 1;
          if (far <= 0 || far >= 1) return [`bit${i}`, { opacity: 0 }];
          const to = ((i + 0.5) / BITS) * TAU;
          const [from, until] = [27 + easeOut(clamp(far * 1.5 - 0.5)) * 11, 27 + easeOut(clamp(far * 1.5)) * (i % 2 ? 9 : 11)];
          return [`bit${i}`, { opacity: n(clamp((1 - far) * 4)), d: `M${n(32 + Math.cos(to) * Math.min(from, until))} ${n(32 + Math.sin(to) * Math.min(from, until))}L${n(32 + Math.cos(to) * until)} ${n(32 + Math.sin(to) * until)}` }];
        })),
      };
    },
  };
}
