// One puppet for all cats. A cat is colors, marks and a costume (see cast.ts).
// 0, 0 is the middle of the body. The cat sits on the floor, at y = FLOOR.
import { edge, either } from '../edge.ts';
import { DOT, HAPPY, WIDE, eyeStrokes } from '../face.ts';
import { TAU, blink, clamp, easeOut, round as n, shake, times, wave } from '../math.ts';
import type { Attributes, Pack, Shape, Values } from '../types.ts';

export type CatSpec = {
  light: string;
  deep: string;
  shade: string;
  ink?: string;
  /** Inside of the ears */
  ear?: string;
  whiskers: string;
  paws: string;
  nose?: string;
  yarn: string;
  /** 1 is normal */
  wide?: number;
  tail?: { wide?: number; tip?: string };
  /** An iris gives it eyes with a slit. The ink is then for the eyes without one, when it laughs */
  eyes?: { gap?: number; y?: number; size?: number; iris?: string };
  /** The face it has when nothing happens */
  rest?: Values;
  isSleepy?: boolean;
  /** On the fur, on the face, and in front of everything */
  marks?: Shape[];
  face?: Shape[];
  /** On its head. It lags a little */
  hat?: Shape[];
  /** Around the face, under it */
  collar?: Shape[];
  front?: Shape[];
};

const INK = '#1d1433';
const FLOOR = 21.5;
const TAIL_FROM = [18.5, 16] as const;
const TAIL_JOINTS = 13;
const TIP_FROM = 9; // the joint where the tip gets its own color
const HEARTS = 4;
const HEART = 'M0 3.400C-6.400-.800-3.600-5.400 0-1.900 3.600-5.400 6.400-.800 0 3.400Z';
const BOX_TOP = 5;
const HUNT = 1500; // ms for one look out of the box
const DUCK = 400; // ms of it that the cat is down in the box
const PAT = 460; // ms between two pats on the yarn
const PUSH = 300; // ms until the cup goes over
const AWAY: Attributes = { transform: 'scale(0)' };

const smooth = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x); };
/** The mouth: half its width, how low the corners are, and how deep it hangs on both sides of the nose */
export const lips = (wide: number, ends: number, dip: number): Values => ({ lipWide: wide, lipEnds: ends, lipDip: dip });
export const SMUG = lips(3.8, 1.3, 3.4);
/** The tail: where it starts to, and how far each third of it turns. In degrees, against the clock */
const tail = (aim: number, a: number, b: number, c: number, long: number): Values => ({ aim, bendA: a, bendB: b, bendC: c, long });
const ears = (left: number, right = left): Values => ({ earL: left, earR: right });
const pawsAt = (lx: number, ly: number, rx: number, ry: number): Values => ({ lx, ly, rx, ry });
const PAW_X = 6.2;
const PAW_Y = 19.8;
const SITTING = pawsAt(-PAW_X, PAW_Y, PAW_X, PAW_Y);
const LAUGH: Values = { ...HAPPY, thick: 3 };
const CURLED = tail(-2, 48, 66, 52, 31);

/** The tip of an ear. -1 is flat, 0 is normal, 1 is all ears */
const earTip = (up: number, wide: number): [x: number, y: number] => (up < 0 ? [13.6 * wide - up * 6, -21.8 - up * 8.4] : [13.6 * wide - up * 0.8, -21.8 - up * 4.6]);

function outlinePath(wide: number, earL: number, earR: number) {
  const head = 17.5 * wide;
  const belly = 22.5 * wide;
  const [leftX, leftY] = earTip(earL, wide);
  const [rightX, rightY] = earTip(earR, wide);
  const side = (x: number, y: number) => `${n((x + head) / 2 + 1.6)} ${n((y - 7) / 2 - 1)}`;
  return `M${n(-leftX - 1.9)} ${n(leftY + 1.5)}Q${n(-leftX)} ${n(leftY - 0.6)} ${n(-leftX + 2.2)} ${n(leftY + 1.4)}L${n(-5.5 * wide)} -15.2Q0 -16.6 ${n(5.5 * wide)} -15.2`
    + `L${n(rightX - 2.2)} ${n(rightY + 1.4)}Q${n(rightX)} ${n(rightY - 0.6)} ${n(rightX + 1.9)} ${n(rightY + 1.5)}Q${side(rightX, rightY)} ${n(head)} -7`
    + `C${n(head + 3.5)} -1 ${n(belly + 0.5)} 7 ${n(belly)} 13C${n(belly - 0.5)} 20 ${n(belly - 5.5)} ${FLOOR} ${n(belly - 12.5)} ${FLOOR}H${n(12.5 - belly)}`
    + `C${n(5.5 - belly)} ${FLOOR} ${n(0.5 - belly)} 20 ${n(-belly)} 13C${n(-belly - 0.5)} 7 ${n(-head - 3.5)} -1 ${n(-head)} -7Q-${side(leftX, leftY)} ${n(-leftX - 1.9)} ${n(leftY + 1.5)}Z`;
}

/** The ear itself, made smaller around its own middle, so it stays inside however the ear moves */
const earInside = (side: number, up: number, wide: number) => {
  const corners = [earTip(up, wide), [17.5 * wide, -7], [5.5 * wide, -15.2]];
  const middle = [0, 1].map((k) => corners.reduce((sum, corner) => sum + corner[k], 0) / 3);
  const [tip, outer, inner] = corners.map((corner) => corner.map((value, k) => middle[k] + (value - middle[k]) * 0.47));
  return `M${n(side * tip[0])} ${n(tip[1])}L${n(side * outer[0])} ${n(outer[1])}L${n(side * inner[0])} ${n(inner[1])}Z`;
};

/** The tail as a row of joints, each one turned a little further. */
function tailJoints(v: Values, life: number): (readonly [number, number])[] {
  const step = v.long / TAIL_JOINTS;
  let [x, y] = TAIL_FROM as readonly [number, number];
  return [[x, y], ...times(TAIL_JOINTS, (i) => {
    const t = (i + 0.5) / TAIL_JOINTS;
    // The swing runs through the tail, and the tip swings the most
    const swing = v.swish * t * t * Math.sin((life / v.beat) * TAU - t * 2.6);
    const angle = ((v.aim + v.bendA * smooth(t / 0.36) + v.bendB * smooth((t - 0.28) / 0.36) + v.bendC * smooth((t - 0.56) / 0.44) + swing) * TAU) / 360;
    x += Math.cos(angle) * step;
    y -= Math.sin(angle) * step;
    return [x, y] as const;
  })];
}

function tailPath(points: (readonly [number, number])[]) {
  const middle = (i: number) => `${n((points[i][0] + points[i + 1][0]) / 2)} ${n((points[i][1] + points[i + 1][1]) / 2)}`;
  const last = points.length - 1;
  return `M${n(points[0][0])} ${n(points[0][1])}L${middle(0)}${times(last - 1, (i) => `Q${n(points[i + 1][0])} ${n(points[i + 1][1])} ${middle(i + 1)}`).join('')}L${n(points[last][0])} ${n(points[last][1])}`;
}

function posesOf(cat: CatSpec, seed: number): Pack['poses'] {
  /** Breathing, a little different for every cat */
  const breath = (life: number, deep = 1): Values => ({ squash: wave(life + seed * 1370, 2900 + seed * 90) * 0.018 * deep });
  const open = (life: number, every = 3900) => blink(life + seed * 733, every + seed * 110);
  const twitch = (life: number) => ((life + seed * 910) % (4300 + seed * 170) < 130 ? -0.45 : 0);

  return {
    idle: {
      still: 0,
      act: (_, life) => ({
        ...breath(life, cat.isSleepy ? 2 : 1), ...CURLED, aim: -2 + wave(life + seed * 600, 3800) * 5, ...ears(0, twitch(life)), lean: wave(life + seed * 400, 5200) * 1.4,
        ...cat.rest, ...(cat.isSleepy ? {} : { open: open(life) * (cat.rest?.open ?? 1) }),
      }),
    },
    listening: {
      still: 500,
      act: (_, life) => {
        // The ears turn on their own, one after the other
        const turn = wave(life, 1500);
        return {
          ...breath(life), ...WIDE, ...tail(-4, 62, 44, -30, 29), ...ears(0.86 + Math.max(0, -turn) * 0.3, 0.86 + Math.max(0, turn) * 0.3), ...lips(1.7, 1.4, 2.4), swish: 9, beat: 900,
          lean: 5, nod: 7 + turn * 1.6, faceX: 1.6, faceY: -0.8, whisk: 7, open: open(life), pupil: 1.75, hear: 1,
        };
      },
    },
    thinking: {
      still: 900,
      // The tail asks the question, and the cat watches the tip of it
      act: (_, life) => ({
        ...breath(life), ...tail(-4, 112, -52, 204, 61), x: -5, ...ears(-0.12, 0.3), ...lips(2.4, 1.1, 1.5), swish: 10, beat: 1500,
        ...pawsAt(-3.4, 9.6 + wave(life, 1500) * 0.8, PAW_X, PAW_Y), lean: -2, nod: -5 + wave(life, 3000) * 2, faceX: 3.4 + wave(life - 200, 1500) * 0.7, faceY: -2.6, uneven: 0.17, open: open(life, 3100), follow: 0.3,
      }),
    },
    searching: {
      still: DUCK + 500,
      act(time, life) {
        const side = Math.floor(time / HUNT) % 2 ? -1 : 1;
        const isDown = time % HUNT < DUCK;
        const [x, y] = isDown ? [side * 2 + wave(life, 130) * 1.4, 19] : [side * 3.6, 4.6];
        return {
          ...breath(life), ...WIDE, ...tail(80, 14, 12, -34, 34), ...ears(isDown ? -0.1 : 0.5), swish: 26, beat: 620, box: 1, rattle: isDown ? 1 : 0,
          ...pawsAt(-12.5 - x, BOX_TOP - y, 12.5 - x, BOX_TOP - y), x, y, lean: isDown ? 0 : side * 6, nod: isDown ? 0 : side * 4, faceX: isDown ? 0 : side * 3.6, faceY: -0.4,
          open: time % HUNT > HUNT - 420 && time % HUNT < HUNT - 300 ? 0.08 : 1, pupil: 2, follow: 0.15,
        };
      },
    },
    working: {
      still: 120,
      act(time, life) {
        const isLeft = Math.floor(time / (PAT / 2)) % 2 === 0;
        return {
          ...tail(6, 74, 30, -40, 28), ...ears(0.15), ...lips(1.9, 1.2, 1.8), swish: 13, beat: 1300, yarn: 1, rate: 0.52, squash: time % (PAT / 2) < 90 ? 0.028 : -0.006,
          ...pawsAt(-9.4, isLeft ? 13.4 : 7.6, 9.4, isLeft ? 7.6 : 13.4), lean: isLeft ? -1.6 : 1.6, faceX: wave(life, PAT * 4) * 1.8, faceY: -1.8, open: open(life, 2700) * 0.74, pupil: 1.5, blep: 1, follow: 0.1,
        };
      },
    },
    done: {
      still: 1000,
      act(time, life) {
        const jump: Values = time < 120 ? { squash: 0.2 } : time < 370 ? { y: -10, squash: -0.15, ...pawsAt(-9, 13, 9, 13) } : time < 520 ? { squash: 0.1 } : {};
        return {
          squash: wave(life, 560) * 0.022, ...LAUGH, whites: 0, shine: 0, ...tail(46, 44, 6, -16, 34), ...ears(0.24), ...lips(3.6, 0.2, 2.4), ...SITTING, swish: 13, beat: 420, gape: 1, cheeks: 1, whisk: 9, lean: wave(life, 1120) * 3.4, nod: wave(life, 1120) * 3, faceY: -0.6, ...jump,
        };
      },
    },
    error: {
      still: 1700,
      act(time, life) {
        const isPushing = time < PUSH + 120;
        // It looks at you, then away, as if nothing happened
        const isLookingAway = !isPushing && (time % 3600 > 900 && time % 3600 < 2500);
        const cup: Values = time < PUSH ? { cup: 1, cupX: -25.5, cupY: 14.5, cupTurn: 0, spill: 0 } : { cup: 1, cupX: -32.5, cupY: 17.4, cupTurn: -98, spill: time > PUSH + 160 ? 1 : 0 };
        return {
          ...breath(life), ...tail(-4, 20, 40, 104, 24), swish: 12, beat: 1100, ...cup, x: 4, y: 0, ...ears(isPushing ? -0.1 : -0.8), whisk: -13, shine: 1, cheeks: 0.2,
          ...(isPushing ? pawsAt(time > 110 ? -21.5 : -14, 9.5, PAW_X, PAW_Y) : SITTING), ...(isPushing ? lips(1.9, 1.2, 1.6) : lips(3, 3, -0.7)), lean: isPushing ? -5 : 0, squash: isPushing ? 0 : 0.05,
          faceX: isPushing ? -3 : isLookingAway ? 4 : -1, faceY: isPushing ? 0 : 1, brow: isPushing ? 0 : 1, open: open(life, 2600), pupil: isPushing ? 1.1 : 1.9, follow: 0.1,
        };
      },
    },
  };
}

export function makeCat(name: string, cat: CatSpec, seed: number): Pack {
  const { wide = 1, ink = INK } = cat;
  const { gap = 6.9, y: eyeY = -3.4, size: eyeSize = 0.92, iris } = cat.eyes ?? {};
  const { wide: tailWide = 5.6, tip } = cat.tail ?? {};
  const sides = [{ side: -1, key: 'left' }, { side: 1, key: 'right' }];
  // What floats next to it is deeper on a light page
  const air = either(cat.shade, cat.light);

  return {
    name,
    color: cat.deep,
    rest: {
      // A little to the left, so there is room for the tail
      x: -3, y: 0, lean: 0, lag: 0, nod: 0, squash: 0, faceX: 0, faceY: 0, open: 1, uneven: 0, brow: 0, whites: iris ? 1 : 0, pupil: 1.35, shine: 1, follow: 1, cheeks: 0, whisk: 0, gape: 0, blep: 0,
      swish: 10, beat: 2600, hear: 0, box: 0, rattle: 0, yarn: 0, cup: 0, cupX: -25.5, cupY: 14.5, cupTurn: 0, spill: 0,
      ...CURLED, ...ears(0), ...SITTING, ...DOT, ...lips(3.6, 1.2, 3),
    },
    feel: {
      other: [4.4, 0.66], x: [2.8, 0.6], y: [3.3, 0.5], lx: [3.3, 0.5], ly: [3.3, 0.5], rx: [3.3, 0.5], ry: [3.3, 0.5], lean: [2.4, 0.44], nod: [2.4, 0.44], squash: [3.6, 0.3], open: [11, 0.95], shine: [7, 1], cheeks: [2.4, 1], follow: [3, 1],
      earL: [4.2, 0.3], earR: [4.2, 0.3], whisk: [3.4, 0.3], lag: [1.8, 0.26],
      // Every third of the tail arrives after the one before it
      aim: [2.4, 0.42], bendA: [2.1, 0.4], bendB: [1.8, 0.38], bendC: [1.5, 0.36], long: [2, 0.7], swish: [1.6, 1], beat: [0.6, 1],
      box: [3.2, 0.52], yarn: [3.2, 0.5], cup: [4.4, 0.6], cupX: [2.2, 0.6], cupY: [3, 0.36], cupTurn: [2.3, 0.36], spill: [1.5, 0.9], rattle: [6, 1], hear: [3, 0.8], whites: [7, 0.95], pupil: [3.4, 0.7],
    },
    poses: Object.fromEntries(Object.entries(posesOf(cat, seed)).map(([state, { still, act }]) => [state, {
      still,
      act(time: number, life: number, look: { x: number; y: number }) {
        const pose = act(time, life, look);
        return { ...pose, lag: (pose.lean ?? 0) * 1.6 + (pose.x ?? 0) };
      },
    }])) as unknown as Pack['poses'],

    shapes(id) {
      const line: Attributes = { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
      const fur = `url(#${id}fur)`;
      return [
        ['defs', '', {}, [
          ['radialGradient', '', { id: `${id}fur`, gradientUnits: 'userSpaceOnUse', cx: -9, cy: -12, r: 42 }, [['stop', '', { 'stop-color': cat.light }], ['stop', '', { offset: 1, 'stop-color': cat.deep }]]],
          // Three times the same path, because copies with <use> are built again in every frame
          ['clipPath', '', { id: `${id}skin` }, [['path', 'skin']]],
          // The bottom of the box. Without a box it is far below the cat. One path, because Safari draws a clip of two shapes very slowly
          ['clipPath', '', { id: `${id}floor` }, [['path', 'floor']]],
        ]],
        ['g', 'boxBack', {}, [['path', '', { d: 'M-25.500 0H25.500L20 6H-20Z', fill: '#8a5427', ...edge('#8a5427', 1.4) }]]],
        ['g', '', { 'clip-path': `url(#${id}floor)` }, [['g', 'cat', {}, [
          ['g', '', line, [
            ['path', 'tailEdge', { stroke: cat.shade, 'stroke-width': tailWide + 2.2 }], ['path', 'tail', { stroke: cat.deep, 'stroke-width': tailWide, transform: 'translate(-.5 -.5)' }],
            ...(tip ? [['path', 'tailTip', { stroke: tip, 'stroke-width': tailWide, transform: 'translate(-.5 -.5)' }] as Shape] : []),
          ]],
          ['path', 'outline', { fill: cat.shade, ...edge(cat.shade) }],
          ['g', '', { 'clip-path': `url(#${id}skin)` }, [
            ['path', 'fur', { fill: fur, transform: 'translate(-1.7 -1.4)' }],
            ...(cat.marks ?? []),
            ['g', '', { fill: cat.ear ?? '#ffb0b8', stroke: cat.ear ?? '#ffb0b8', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, [['path', 'insideL'], ['path', 'insideR']]],
          ]],
          ...(cat.collar ?? []),
          ['g', 'face', {}, [
            ['g', 'cheeks', { fill: '#ff6f9f' }, [-1, 1].map((side): Shape => ['ellipse', '', { cx: side * 12, cy: 2.6, rx: 2.7, ry: 1.7 }])],
            ['g', '', { ...line, stroke: cat.whiskers, 'stroke-width': 1.15 }, [['path', 'whiskL', { d: 'M0-1.200-5.500-2.200M0 1.300-5.500 2.300' }], ['path', 'whiskR', { d: 'M0-1.200 5.500-2.200M0 1.300 5.500 2.300' }]]],
            ...(iris ? sides.map(({ key }): Shape => ['g', `${key}Iris`, {}, [['ellipse', '', { rx: 4.5, ry: 4.8, fill: iris }], ['ellipse', `${key}Slit`, { ry: 4, fill: INK }], ['circle', '', { cx: 1.2, cy: -1.9, r: 1.1, fill: '#fff' }]]]) : []),
            ...sides.map(({ key }): Shape => ['g', key, { ...line, stroke: ink }, [['path', `${key}A`], ['path', `${key}B`], ['circle', `${key}Shine`, { cy: -2.300, r: 1.300, fill: '#fff', stroke: 'none' }]]]),
            ['g', '', { ...line, stroke: ink, 'stroke-width': 1.7 }, sides.map(({ key }): Shape => ['path', `${key}Brow`, { d: 'M2.600 1-2.200-1' }])],
            ['g', 'gape', {}, [['path', '', { d: 'M-3.300 0H3.300Q3.200 5 0 5T-3.300 0Z', fill: iris ? INK : ink, stroke: iris ? INK : ink, 'stroke-width': 1.4, 'stroke-linejoin': 'round' }], ['ellipse', '', { cy: 3.700, rx: 1.900, ry: 1.500, fill: '#ff7fa8' }]]],
            ['g', 'blep', {}, [['path', '', { d: 'M-1.600 0H1.600V1.700A1.600 1.600 0 0 1-1.600 1.700Z', fill: '#ff7fa8' }]]],
            ['path', 'lips', { ...line, stroke: ink, 'stroke-width': 1.7 }],
            ['path', '', { d: 'M-1.500 1.300H1.500Q1.500 2.700 0 3.100-1.500 2.700-1.500 1.300Z', fill: cat.nose ?? '#ff7f9c', stroke: cat.nose ?? '#ff7f9c', 'stroke-width': 1, 'stroke-linejoin': 'round' }],
            ...(cat.face ?? []),
          ]],
          ...(cat.hat ? [['g', 'hat', {}, cat.hat] as Shape] : []),
          ...(cat.front ? [['g', '', {}, cat.front] as Shape] : []),
          ['g', 'sounds', { ...line, stroke: cat.light, 'stroke-width': 2.1 }, [['g', '', { stroke: air }, times(2, (i): Shape => ['path', `sound${i}`, { d: i ? 'M0-7Q5.600 0 0 7' : 'M0-4Q3.400 0 0 4' }])]]],
        ]]]],
        ['g', 'boxFront', {}, [
          ['path', '', { d: 'M-25.500 0-33 5.500-29 9-22 3ZM25.500 0 33 5.500 29 9 22 3Z', fill: '#e8b57c', ...edge('#b97a3e', 1.4) }],
          ['path', '', { d: 'M-25.500 0H25.500L23.500 16.500Q23.400 17.500 22.400 17.500H-22.400Q-23.400 17.500-23.500 16.500Z', fill: '#d99a5b', ...edge('#b97a3e') }], ['path', '', { d: 'M18 0H25.500L23.500 16.500Q23.400 17.500 22.400 17.500H16.500Z', fill: '#b97a3e', 'fill-opacity': 0.55 }],
          ['path', '', { d: 'M-3.500 0H3.500V6.500L1.800 5.200 0 6.500-1.800 5.200-3.500 6.500Z', fill: '#f6dcb4' }],
        ]],
        ['g', 'yarn', {}, [
          ['path', '', { ...line, d: 'M4 8.300C10 9.500 13 6 17 8.200S22 8 24 6.500', stroke: cat.yarn, 'stroke-width': 1.900 }],
          ['circle', '', { r: 9.4, fill: cat.yarn }],
          ['g', 'spin', { ...line, stroke: '#fff', 'stroke-opacity': 0.55, 'stroke-width': 1.500 }, [['path', '', { d: 'M-7.500-2.500Q-1-8.500 6.500-4.500M-8 1.500Q-1-5.500 8 .500M-6 5.500Q-3-.500 3-1.500M0 7.800Q1 2 7 3.200M-3.500 7Q-1.500 1.500 4.500 .800' }]]],
          ['path', '', { ...line, d: 'M7.300-3.300A8 8 0 0 1-3.300 7.300', stroke: '#1d1433', 'stroke-opacity': 0.16, 'stroke-width': 2.600 }],
        ]],
        ['g', 'arms', {}, sides.flatMap(({ key }): Shape[] => [
          ['path', `${key}Edge`, { ...line, stroke: cat.shade }], ['path', `${key}Arm`, { ...line, stroke: fur }], ['ellipse', `${key}Paw`, { fill: cat.paws, ...edge(cat.shade, 0.9) }],
        ])],
        ['g', 'spill', {}, [['ellipse', '', { rx: 7.5, ry: 2, fill: either('#8a5a3c', '#a86f49') }], ['circle', '', { cx: -10, cy: 0.6, r: 1.2, fill: either('#8a5a3c', '#a86f49') }]]],
        ['g', 'cup', {}, [
          ['path', '', { ...line, d: 'M-4.500-2.600C-9.500-3.600-9.500 4-4.200 3', stroke: '#6f97ff', 'stroke-width': 2.200 }], ['path', '', { d: 'M-5.500-6H5.500V3.500Q5.500 7 2 7H-2Q-5.500 7-5.500 3.500Z', fill: '#8fb0ff', ...edge('#4f74dd', 1.4) }],
          ['path', '', { d: 'M2.500-6H5.500V3.500Q5.500 7 2 7H.500Q2.500 6 2.500 3Z', fill: '#4f74dd', 'fill-opacity': 0.5 }], ['ellipse', '', { cy: -6, rx: 5.500, ry: 1.500, fill: '#dbe6ff' }],
        ]],
        ['g', '', { fill: '#ff5f8f' }, times(HEARTS, (i): Shape => ['path', `heart${i}`, { d: HEART }])],
      ];
    },

    frame(v, { state, time, life, phase }) {
      const own = life + seed * 517;
      const wow = clamp(v.wow);
      const high = clamp(1 - v.squash - v.press + wow * 0.05, 0.62, 1.4);
      const x = v.x + (state === 'error' && time > PUSH ? shake(time - PUSH, 4) : 0);
      const place = `translate(${n(32 + x)} ${n(33 + FLOOR + v.y)}) skewX(${n(-v.lean - v.gazeX * 2.5)}) scale(${n(1 / high)} ${n(high)}) translate(0 ${-FLOOR})`;
      const [earL, earR] = [v.earL + wow * 0.6, v.earR + wow * 0.6];
      const joints = tailJoints({ ...v, swish: v.swish + wow * 24 }, own);
      const tail = { d: tailPath(joints) };
      const outline = { d: outlinePath(wide, earL, earR) };
      const [strokeA, strokeB] = eyeStrokes(v);
      const open = v.open * (1 + wow * 0.12);
      const whites = iris ? clamp(v.whites) : 0;
      const [lookX, lookY] = [v.faceX + v.gazeX * v.follow * 4, v.faceY + v.gazeY * v.follow * 2.8];

      const eye = ({ side, key }: { side: number; key: string }) => {
        const size = eyeSize * (1 + wow * 0.12 - (side < 0 ? v.uneven : -v.uneven * 0.3));
        const spot = `translate(${n(side * gap)} ${n(eyeY)})`;
        return {
          [key]: { transform: `${spot} scale(${n(-side * size * (1 - whites))} ${n(open * size * (1 - whites))})`, 'stroke-width': n(v.thick) },
          [`${key}A`]: { d: strokeA }, [`${key}B`]: { d: strokeB },
          [`${key}Shine`]: { opacity: n(clamp(v.shine)), cx: side > 0 ? -1 : 1 },
          ...(iris ? { [`${key}Iris`]: { transform: `${spot} scale(${n(size * whites)} ${n(open * size * whites)})` }, [`${key}Slit`]: { rx: n(clamp(v.pupil + wow * 1.4, 0.5, 3.6)) } } : {}),
        };
      };

      const paw = (side: number, key: string, handX: number, handY: number) => {
        const lifted = clamp((PAW_Y - handY) / 7) * (1 - clamp(v.box * 1.4));
        const up = lifted < 0.04 ? 0 : lifted; // or a hair of the arm stays
        const [fromX, fromY] = [side * 9.5, 14];
        const wrist = 0.28;
        return {
          [`${key}Edge`]: { d: `M${n(handX + (fromX - handX) * wrist)} ${n(handY + (fromY - handY) * wrist)}L${n(handX)} ${n(handY)}`, 'stroke-width': n(up * 9.2) },
          [`${key}Arm`]: { d: `M${n(fromX)} ${n(fromY)}L${n(handX)} ${n(handY)}`, 'stroke-width': n(up * 7) },
          [`${key}Paw`]: { cx: n(handX), cy: n(handY), rx: n(4.5 - up * 0.6), ry: n(3 + up * 0.7) },
        };
      };

      const whisk = (side: number) => ({ transform: `translate(${side * 12.2} 2.4) rotate(${n(-side * (v.whisk + wow * 9 + wave(own, 2300) * 1.2))})` });
      const box = clamp(v.box, 0, 1.1);
      const boxAt = (y: number) => (v.box < 0.01 ? AWAY : { transform: `translate(${n(32 + wave(life, 105) * v.rattle * 0.8)} ${n(33 + y + (1 - box) * 14)}) rotate(${n(wave(life, 150) * v.rattle * 1.4)}) scale(${n(box)})` });

      return {
        cat: { transform: place }, arms: { transform: place },
        outline, fur: outline, skin: outline, insideL: { d: earInside(-1, earL, wide) }, insideR: { d: earInside(1, earR, wide) },
        floor: { d: `M-40-40H104V${v.box > 0.3 ? 33 + BOX_TOP + 1 : 104}H-40ZM9 30H55V54H9Z` },
        tailEdge: tail, tail, ...(tip ? { tailTip: { d: tailPath(joints.slice(TIP_FROM)) } } : {}),
        face: { transform: `translate(${n(lookX)} ${n(lookY)}) rotate(${n(v.nod)})` },
        cheeks: { opacity: n(clamp(v.cheeks) * 0.6) },
        whiskL: whisk(-1), whiskR: whisk(1),
        ...Object.assign({}, ...sides.map(eye)),
        ...Object.fromEntries(sides.map(({ side, key }) => [`${key}Brow`, { transform: `translate(${n(side * (gap + 0.4))} ${n(eyeY - 7.4 + Math.max(0, -v.brow) * 1.8)}) scale(${side} ${n(v.brow)})`, opacity: n(clamp(Math.abs(v.brow))) }])),
        lips: { d: `M${n(-v.lipWide)} ${n(3.4 + v.lipEnds)}Q${n(-v.lipWide * 0.5)} ${n(3.6 + v.lipDip)} 0 4.200Q${n(v.lipWide * 0.5)} ${n(3.6 + v.lipDip)} ${n(v.lipWide)} ${n(3.4 + v.lipEnds)}` },
        gape: v.gape + wow < 0.02 ? AWAY : { transform: `translate(0 5) scale(${n(clamp(v.gape + wow * 0.7, 0, 1.15))})` },
        blep: v.blep < 0.02 ? AWAY : { transform: `translate(0 5) scale(1 ${n(clamp(v.blep, 0, 1.2))})` },
        ...(cat.hat ? { hat: { transform: `rotate(${n((v.lag - v.lean * 1.6 - v.x) * 0.7)} 0 -14) translate(0 ${n(clamp(-v.squash * 8, -1, 2.5))})` } } : {}),
        boxBack: boxAt(BOX_TOP - 1), boxFront: boxAt(BOX_TOP),
        yarn: v.yarn < 0.01 ? AWAY : { transform: `translate(${n(32 + v.x + wave(life, PAT * 4) * 1.6)} ${n(33 + FLOOR - 9.4 * clamp(v.yarn, 0, 1.1))}) scale(${n(clamp(v.yarn, 0, 1.1))})` },
        spin: { transform: `rotate(${n(phase * 360)})` },
        ...paw(-1, 'left', v.lx, v.ly), ...paw(1, 'right', v.rx, v.ry),
        spill: v.spill < 0.01 ? AWAY : { transform: `translate(${n(32 + v.x - 40)} ${33 + FLOOR + 0.4}) scale(${n(clamp(v.spill))})` },
        cup: v.cup < 0.01 ? AWAY : { transform: `translate(${n(32 + v.x + v.cupX)} ${n(33 + v.cupY)}) rotate(${n(v.cupTurn)}) scale(${n(clamp(v.cup, 0, 1.1))})` },
        ...Object.fromEntries(times(2, (i) => {
          const beat = 0.5 + 0.5 * Math.sin((life / 760) * TAU - i * 1.4);
          return [`sound${i}`, v.hear < 0.01 ? AWAY : { transform: `translate(${n(20.5 * wide + i * 3.4 + beat)} -17) rotate(-28) scale(${n(Math.max(0, v.hear))})`, opacity: n(0.35 + beat * 0.65) }];
        })),
        ...Object.fromEntries(times(HEARTS, (i) => {
          // They keep coming, one after the other, as long as it purrs
          const age = time - 190 - i * 330;
          const far = state === 'done' && age > 0 ? (age % (HEARTS * 330)) / (HEARTS * 330) : 0;
          if (!far) return [`heart${i}`, AWAY];
          const side = i % 2 ? 1 : -1;
          return [`heart${i}`, { transform: `translate(${n(32 + side * (15 + easeOut(far) * (8 + i * 1.5)))} ${n(20 - easeOut(far) * (19 + i))}) rotate(${n(side * 14 + wave(life + i * 300, 1200) * 8)}) scale(${n(Math.sin(Math.min(1, far * 1.15) * Math.PI) ** 0.7 * (i > 1 ? 0.8 : 1.15) || 0)})` }];
        })),
      };
    },
  };
}
