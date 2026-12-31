// One puppet for all ghosts. A ghost is a shape, a face and a costume (see cast.ts).
// 0, 0 is the middle of the body, and the head is up.
import { edge, either } from '../edge.ts';
import { ASLEEP, CROSS, DOT, HAPPY, WIDE, eyeStrokes, mouth } from '../face.ts';
import { TAU, blink, clamp, easeOut, round as n, shake, times, wave } from '../math.ts';
import type { Attributes, Pack, Shape, Values } from '../types.ts';

export type Costume = {
  /** Behind the body, with 0, 0 at the top of the head */
  back?: Shape[];
  /** In front of the body, with 0, 0 at the top of the head */
  front?: Shape[];
  /** On the body, with 0, 0 in the middle of it */
  body?: Shape[];
  /** On the face, with 0, 0 between the eyes */
  face?: Shape[];
  /** The part that swings the most, and the point it hangs from */
  dangle?: { at: [x: number, y: number]; shapes: Shape[] };
  /** Degrees */
  tilt?: number;
  shoes?: string;
};

export type GhostSpec = {
  name: string;
  light: string;
  deep: string;
  shade: string;
  ink?: string;
  cheeks?: string;
  /** Half of the width of the head and of the hem, then top and bottom */
  wide: number;
  hem: number;
  top: number;
  bottom: number;
  /** How many waves the hem has. 0 is one tail */
  waves: number;
  /** The head ends in a tip here */
  tip?: [x: number, y: number];
  eyes?: { count?: 1 | 2; gap?: number; y?: number; size?: number; white?: number };
  mouthY?: number;
  /** The face it has when nothing happens */
  rest?: Values;
  fangs?: 0 | 1 | 2;
  hasTongue?: boolean;
  isSleepy?: boolean;
  /** For a body that gets narrow, where arms at the sides would hang in the air: where they start, and where the hands rest */
  arms?: { from: [left: number, right: number, y: number]; rest: [lx: number, ly: number, rx: number, ry: number] };
  costume?: Costume;
};

const armsOf = ({ wide, arms }: GhostSpec): NonNullable<GhostSpec['arms']> => arms ?? { from: [4.5 - wide, wide - 4.5, 5], rest: [-wide - 3, 7.5, wide + 3, 7.5] };

const INK = '#1d1433';
const STARS = 5;
const STAR = 'M0-4.200Q.700-.700 4.200 0 .700.700 0 4.200-.700.700-4.200 0-.700-.700 0-4.200Z';
const BEAT = 420; // ms between two taps on the laptop
const LOOK_TIME = 950; // ms the magnifier stays on one side

const AWAY: Attributes = { transform: 'scale(0)' };

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

function bodyPath(ghost: GhostSpec, drag: number, life: number, melt: number) {
  const { wide, hem, top, waves, tip } = ghost;
  const bottom = ghost.bottom - melt * 3;
  const cheek = top + wide * 1.04;
  const [tipX, tipY] = tip ? [tip[0] - drag * 0.7 + wave(life, 1900) * 1.2, tip[1]] : [0, top];
  const left = tip
    ? `C${-wide} ${n(cheek - 15)} ${n(tipX - 13)} ${n(top + 5)} ${n(tipX)} ${n(tipY)}`
    : `C${-wide} ${n(cheek - wide * 0.59)} ${n(-wide * 0.57)} ${top} 0 ${top}`;
  const right = tip
    ? `C${n(tipX - 2)} ${n(top + 5)} ${wide} ${n(top + 3)} ${wide} ${n(cheek)}`
    : `C${n(wide * 0.57)} ${top} ${wide} ${n(cheek - wide * 0.59)} ${wide} ${n(cheek)}`;

  if (!waves) {
    const [x, y] = [hem + drag * 1.5 + wave(life, 1500) * 2.4, bottom + wave(life, 2100) * 0.8];
    return `M${n(x)} ${n(y)}C${n(x - 12)} ${n(y + 1)} ${-wide} ${n(cheek + 19)} ${-wide} ${n(cheek)}${left}${right}C${wide} ${n(cheek + 14)} ${n(x - 7)} ${n(y - 9)} ${n(x)} ${n(y)}Z`;
  }

  const end = hem + melt * 3.5;
  const step = (end * 2) / waves;
  const size = Math.min(7.5, step * 0.62);
  const lobes = times(waves, (i) => {
    const from = end + drag - i * step;
    const high = size * (1 + 0.38 * Math.sin((life / 1250) * TAU - i * 1.7));
    const notch = i === waves - 1 ? bottom : bottom - 1.6 + Math.sin((life / 1250) * TAU - i * 1.7) * 0.9;
    return `C${n(from - step * 0.06)} ${n(bottom + high)} ${n(from - step * 0.94)} ${n(bottom + high)} ${n(from - step)} ${n(notch)}`;
  }).join('');
  return `M${n(-end + drag)} ${n(bottom)}C${n(-end + drag * 0.6)} ${n(bottom - 9)} ${-wide} ${n(cheek + 9)} ${-wide} ${n(cheek)}${left}${right}C${wide} ${n(cheek + 9)} ${n(end + drag * 0.6)} ${n(bottom - 9)} ${n(end + drag)} ${n(bottom)}${lobes}Z`;
}

function posesOf(ghost: GhostSpec, seed: number): Pack['poses'] {
  const { wide } = ghost;
  const lipsY = ghost.mouthY ?? 6;
  const chin = Math.min(lipsY + 7.5, 15);
  const [restX, restY] = armsOf(ghost).rest;
  const hands = (lx: number, ly: number, rx: number, ry: number): Values => ({ lx, ly, rx, ry });
  /** Floating, a little different for every ghost */
  const float = (life: number, high = 1.7): Values => {
    const own = life + seed * 1370;
    return { y: wave(own, 2900 + seed * 90) * high, tilt: wave(own, 4300 + seed * 130) * 2.4, squash: wave(own + 500, 2900 + seed * 90) * 0.02 };
  };
  const open = (life: number, every = 3700) => blink(life + seed * 733, every + seed * 110);

  return {
    idle: {
      still: 0,
      act: (_, life) => ({ ...float(life), ...ghost.rest, ...(ghost.isSleepy ? { ...ASLEEP, squash: wave(life, 3600) * 0.05, whites: 0, shine: 0 } : { open: open(life) }) }),
    },
    listening: {
      still: 500,
      act: (_, life) => ({ ...float(life, 1), ...WIDE, ...mouth(1.5, -1.4, 1.6), ...hands(restX, restY, wide + 1, -3 + wave(life, 700) * 0.8), tilt: 11 + wave(life, 2200) * 2, faceX: 2, open: open(life), hear: 1 }),
    },
    thinking: {
      still: 900,
      act: (_, life) => ({
        ...float(life, 1.3), ...mouth(2.2, 0.3), ...hands(restX, restY, 6 + wave(life, 900) * 0.7, chin + wave(life, 900) * 0.6), tilt: -7 + wave(life, 3000) * 3,
        faceX: 2.6 + wave(life, 3000) * 1.4, faceY: -2.8, uneven: 0.16, open: open(life, 3000), think: 1, follow: 0.3,
      }),
    },
    searching: {
      still: 400,
      act(time, life) {
        const side = Math.floor(time / LOOK_TIME) % 2 ? -1 : 1;
        return {
          ...float(life, 1), ...WIDE, ...mouth(1.9, -0.4, 0.9), ...hands(restX, restY, side * 8 + 1, 7 + wave(life, LOOK_TIME) * 1.5), x: side * 3.2, tilt: side * 6,
          faceX: side * 4.6, faceY: 0.6, open: time % LOOK_TIME < 110 ? 0.1 : 1, lens: 1, zoom: side, follow: 0.15,
        };
      },
    },
    working: {
      still: 60,
      act(time, life) {
        const isLeft = Math.floor(time / (BEAT / 2)) % 2 === 0;
        return {
          ...float(life, 0.6), ...DOT, ...mouth(2, 0.2), ...hands(-15.5, isLeft ? 19 : 14.5, 15.5, isLeft ? 14.5 : 19), tilt: isLeft ? -2 : 2, squash: time % BEAT < 130 ? 0.05 : -0.01,
          faceX: wave(life, 1500) * 2.6, faceY: -0.6, open: open(life, 2300) * 0.72, laptop: 1, follow: 0.1,
        };
      },
    },
    done: {
      still: 1000,
      act(time, life) {
        const up = wave(life, 640) * 2.4;
        const jump: Values = time < 130 ? { squash: 0.2, y: 3 } : time < 360 ? { y: -11, squash: -0.16 } : {};
        return { ...float(life, 2.2), ...HAPPY, ...mouth(4.4, 0.3, 9), ...hands(-wide - 5, -9 + up, wide + 5, -9 - up), cheeks: 1, whites: 0, shine: 0, tilt: wave(life, 1280) * 5, ...jump };
      },
    },
    error: {
      still: 1300,
      act: (_, life) => ({
        ...CROSS, ...mouth(3.2, -2.8), ...hands(-wide + 3, lipsY + 1, wide - 3, lipsY + 1), melt: 1, whites: 0, shine: 0, y: 3 + wave(life, 2600) * 0.8, squash: 0.06,
        tilt: wave(life, 2600) * 4, faceY: 1.2, follow: 0.1,
      }),
    },
  };
}

export function makeGhost(ghost: GhostSpec, seed: number): Pack {
  const { wide, top, costume = {} } = ghost;
  const { from: [armLeft, armRight, armY], rest: [lx, ly, rx, ry] } = armsOf(ghost);
  const { count = 2, gap = 7.2, y: eyeY = -6, size: eyeSize = 1, white = 0 } = ghost.eyes ?? {};
  const mouthY = ghost.mouthY ?? 6;
  const ink = ghost.ink ?? INK;
  // What floats next to it is deeper on a light page. Mew is dark enough as it is
  const air = either(/^#[0-9a-b]/.test(ghost.light) ? ghost.light : ghost.deep, ghost.light);
  const sides = count === 1 ? [0] : [-1, 1];
  const eyes = sides.map((side) => ({ side, key: side > 0 ? 'right' : 'left' }));

  return {
    name: ghost.name,
    color: ghost.deep,
    rest: {
      x: 0, y: 0, tilt: 0, lag: 0, lagY: 0, squash: 0, melt: 0, faceX: 0, faceY: 0, open: 1, uneven: 0, whites: 1, shine: 1, follow: 1, cheeks: 0.55,
      lx, ly, rx, ry, zoom: 0, hear: 0, think: 0, lens: 0, laptop: 0, ...DOT, ...mouth(3.2, 2.6), ...ghost.rest,
    },
    feel: {
      other: [4.4, 0.66], x: [2.6, 0.5], y: [3.4, 0.4], tilt: [2.3, 0.42], squash: [3.8, 0.3], open: [11, 0.95], shine: [7, 1], cheeks: [2.4, 1], follow: [3, 1],
      // Late and loose, so the hem and the hat arrive after the body
      lag: [1.7, 0.24], lagY: [2, 0.22], melt: [2.2, 0.42],
      lx: [3.6, 0.46], ly: [3.6, 0.46], rx: [4, 0.5], ry: [4, 0.5], lens: [3.8, 0.46], laptop: [3.4, 0.48], hear: [3, 0.8], think: [2.6, 0.6], whites: [6, 0.9],
    },
    poses: Object.fromEntries(Object.entries(posesOf(ghost, seed)).map(([state, { still, act }]) => [state, {
      still,
      act(time: number, life: number, look: { x: number; y: number }) {
        const pose: Values = act(time, life, look);
        return { ...pose, lag: (pose.tilt ?? 0) + (pose.x ?? 0) * 2, lagY: pose.y ?? 0 };
      },
    }])) as unknown as Pack['poses'],

    shapes(id) {
      const line: Attributes = { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
      const clip = { 'clip-path': `url(#${id}skin)` };
      return [
        ['defs', '', {}, [
          ['radialGradient', '', { id: `${id}fill`, gradientUnits: 'userSpaceOnUse', cx: n(-wide * 0.35), cy: n(top + 8), r: 46 }, [['stop', '', { 'stop-color': ghost.light }], ['stop', '', { offset: 1, 'stop-color': ghost.deep }]]],
          // One outline for the shade, the skin and the clip, so a frame writes it once
          ['path', 'outline', { id: `${id}outline` }],
          ['clipPath', '', { id: `${id}skin` }, [['use', '', { href: `#${id}outline` }]]],
          ...(ghost.hasTongue ? [['clipPath', '', { id: `${id}mouth` }, [['path', 'mouthClip']]] as Shape] : []),
        ]],
        ['g', 'ghost', {}, [
          ...(costume.back ? [['g', 'hatBack', {}, costume.back] as Shape] : []),
          ...(costume.shoes ? ['shoeL', 'shoeR'].map((key): Shape => ['g', key, {}, [
            ['path', '', { fill: costume.shoes!, d: 'M-3.600-5H2V-1.500C5-1.400 7 .200 7 2.600H-3.600Z' }], ['path', '', { ...line, stroke: '#fff', 'stroke-width': 1.9, d: 'M-3 3.200H6.500' }],
          ]]) : []),
          ['use', '', { href: `#${id}outline`, fill: ghost.shade, ...edge(ghost.shade) }],
          ['g', '', clip, [['use', '', { href: `#${id}outline`, fill: `url(#${id}fill)`, transform: 'translate(-1.7 -1.5)' }], ...(costume.body ?? [])]],
          ['g', 'face', {}, [
            ['g', 'cheeks', { fill: ghost.cheeks ?? '#ff7eb0' }, [-1, 1].map((side): Shape => ['ellipse', '', { cx: n(side * (count === 1 ? 11.5 : gap + 5.6)), cy: mouthY - 2.4, rx: 2.9, ry: 1.9 }])],
            ...(white ? eyes.map(({ side, key }): Shape => ['circle', `${key}White`, { cx: side * gap, cy: eyeY, fill: '#fff' }]) : []),
            ...eyes.map(({ key }): Shape => ['g', key, { ...line, stroke: ink }, [['path', `${key}A`], ['path', `${key}B`], ['circle', `${key}Shine`, { cx: 1.1, cy: -2.4, r: 1.25, fill: '#fff', stroke: 'none' }]]]),
            ['g', 'mouth', {}, [
              ['path', 'lips', { fill: ink, stroke: ink, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }],
              ...(ghost.hasTongue ? [['g', '', { 'clip-path': `url(#${id}mouth)` }, [['ellipse', 'tongue', { rx: 4.6, ry: 3.4, fill: '#ff6f91' }]]] as Shape] : []),
              ...times(ghost.fangs ?? 0, (i): Shape => ['path', `fang${i}`, { fill: '#fff', d: 'M-1.500 0H1.500L.300 2.900Q0 3.300-.300 2.900Z' }]),
            ]],
            ...(costume.face ?? []),
          ]],
          ...(costume.front || costume.dangle ? [['g', 'hat', {}, [...(costume.dangle ? [['g', 'dangle', {}, costume.dangle.shapes] as Shape] : []), ...(costume.front ?? [])]] as Shape] : []),
          ['g', 'laptop', {}, [
            ['rect', '', { x: -14, y: -9, width: 28, height: 18, rx: 3.4, fill: '#8d93a8' }], ['rect', '', { x: -14, y: -9, width: 28, height: 16.6, rx: 3.4, fill: '#d9dce8' }],
            ['path', '', { d: STAR, fill: '#fff', transform: 'translate(0 -.7)' }], ['rect', '', { x: -17.5, y: 8, width: 35, height: 3, rx: 1.5, fill: '#b3b8ca' }],
          ]],
          ['g', 'lens', {}, [
            ['path', '', { ...line, stroke: '#ffb52e', 'stroke-width': 3.4, d: 'M0 0V-5' }], ['circle', '', { cy: -12.5, r: 7, fill: 'none', ...edge('#8b90b5', 4.2) }], ['circle', '', { cy: -12.5, r: 7, fill: '#dff4ff', 'fill-opacity': 0.45, stroke: '#fff', 'stroke-width': 2.6 }],
            ['path', '', { ...line, stroke: '#fff', 'stroke-width': 1.5, d: 'M-3.600-14Q-3-16.400-.600-16.600' }],
          ]],
          ...['l', 'r'].flatMap((key): Shape[] => [['path', `${key}Edge`, { ...line, stroke: ghost.shade, 'stroke-width': 8.6 }], ['path', `${key}Arm`, { ...line, stroke: `url(#${id}fill)`, 'stroke-width': 6.6 }]]),
          // Older browsers skip light-dark() and take the color of the group around it
          ['g', '', { fill: ghost.light }, [['g', '', { fill: air }, times(3, (i): Shape => ['circle', `thought${i}`])]]],
          ['g', '', { ...line, stroke: ghost.light, 'stroke-width': 2.2 }, [['g', '', { stroke: air }, times(2, (i): Shape => ['path', `sound${i}`, { d: i ? 'M0-7.500Q6 0 0 7.500' : 'M0-4.500Q3.600 0 0 4.500' }])]]],
        ]],
        ['g', '', { fill: '#ffd84d' }, times(STARS, (i): Shape => ['path', `star${i}`, { d: STAR }])],
      ];
    },

    frame(v, { state, time, life }) {
      const own = life + seed * 517;
      const wow = clamp(v.wow);
      const high = clamp(1 - v.squash - v.press + wow * 0.06, 0.62, 1.4);
      const x = v.x + v.gazeX * 0.8 + (state === 'error' ? shake(time, 6) : 0);
      const late = v.lag - v.tilt - v.x * 2; // how far everything loose hangs behind
      const body = bodyPath(ghost, clamp(late * 0.42 + wave(own, 2700) * 0.9, -9, 9), own, v.melt);
      const [gazeX, gazeY] = [v.gazeX * v.follow, v.gazeY * v.follow];
      const [strokeA, strokeB] = eyeStrokes(v);
      const open = v.open * (1 + wow * 0.12);
      const whites = clamp(v.whites, 0, 1.2) * white;

      const eye = ({ side, key }: { side: number; key: string }) => {
        const size = eyeSize * (1 + (white ? (1 - clamp(v.whites)) * 0.35 : 0) + clamp(v.zoom * (side || 1)) * 0.3 + wow * 0.12 - (white ? 0 : side < 0 ? v.uneven : -v.uneven * 0.35));
        // Pupils move inside the white. Eyes without a white move with the face
        const [moveX, moveY] = whites > 1 ? [clamp(gazeX * 0.4 + v.faceX / 9, -0.4, 0.4) * whites, clamp(gazeY * 0.3 + v.faceY / 9, -0.26, 0.26) * whites] : [0, 0];
        return {
          [key]: { transform: `translate(${n(side * gap + moveX)} ${n(eyeY + moveY)}) scale(${n((side < 0 ? 1 : count === 1 ? 1 : -1) * size)} ${n(open * size)})`, 'stroke-width': n(v.thick) },
          [`${key}A`]: { d: strokeA }, [`${key}B`]: { d: strokeB },
          [`${key}Shine`]: { opacity: n(clamp(v.shine)), cx: side > 0 ? -1.1 : 1.1 },
          ...(white ? { [`${key}White`]: { r: n(Math.max(0, whites * (0.86 + open * 0.14))) } } : {}),
        };
      };

      const lips = `M${n(-v.mouthWide)} 0Q0 ${n(v.upper - wow * 2)} ${n(v.mouthWide)} 0Q0 ${n(v.lower + wow * 7)} ${n(-v.mouthWide)} 0Z`;
      const arm = (key: string, side: number, handX: number, handY: number) => {
        // The shoulder goes along when the hand reaches out, so an arm never lies across the whole body
        const shoulder = side < 0 ? armLeft : armRight;
        const [fromX, fromY] = [side * clamp(side * handX * 0.8, side * shoulder, Math.max(side * shoulder, wide - 4.5)), armY];
        const [toX, toY] = [mix(handX, side * (wide + 6), wow), mix(handY, -10, wow)];
        const [bendX, bendY] = [(fromX + toX) / 2 + side * 1.5, (fromY + toY) / 2 + 1.5];
        // The dark edge is only around the hand. The arm itself melts into the body
        const wrist = (from: number, bend: number, to: number) => mix(mix(from, bend, 0.65), mix(bend, to, 0.65), 0.65);
        return {
          [`${key}Edge`]: { d: `M${n(wrist(fromX, bendX, toX))} ${n(wrist(fromY, bendY, toY))}L${n(toX)} ${n(toY)}` },
          [`${key}Arm`]: { d: `M${n(fromX)} ${n(fromY)}Q${n(bendX)} ${n(bendY)} ${n(toX)} ${n(toY)}` },
        };
      };
      const lift = clamp((v.lagY - v.y) * 0.4, -1.2, 5);
      const hat = { transform: `translate(0 ${n(top - lift)}) rotate(${n(late * 0.35 + (costume.tilt ?? 0))} 0 4)` };
      const pop = (amount: number) => n(Math.max(0, amount));

      return {
        ghost: { transform: `translate(${n(32 + x)} ${n(33 + v.y + v.gazeY * 0.8)}) rotate(${n(v.tilt)}) scale(${n(1 / high)} ${n(high)})` },
        outline: { d: body },
        hatBack: hat, hat,
        ...(costume.dangle ? { dangle: { transform: `rotate(${n(late * 1.5 + wave(own, 1700) * 5)} ${costume.dangle.at.join(' ')})` } } : {}),
        shoeL: { transform: `translate(-9 ${n(ghost.bottom + 5.5 + Math.max(0, wave(own, 1500)) * 1.5)}) rotate(${n(wave(own, 1500) * 9)}) scale(-1 1)` },
        shoeR: { transform: `translate(7 ${n(ghost.bottom + 5.5 + Math.max(0, -wave(own, 1500)) * 1.5)}) rotate(${n(wave(own, 1500) * 9)})` },
        face: { transform: `translate(${n(v.faceX + gazeX * (whites > 1 ? 2 : 4.5))} ${n(v.faceY + gazeY * (whites > 1 ? 1.5 : 3.2))})` },
        cheeks: { opacity: n(clamp(v.cheeks) * 0.8) },
        ...Object.assign({}, ...eyes.map(eye)),
        mouth: { transform: `translate(0 ${n(mouthY)})` },
        lips: { d: lips }, mouthClip: { d: lips },
        tongue: { cy: n(v.lower * 0.5 + wow * 3.5) },
        fang0: { transform: `translate(${n(-v.mouthWide * 0.5)} ${n(v.upper * 0.4)})` }, fang1: { transform: `translate(${n(v.mouthWide * 0.5)} ${n(v.upper * 0.4)})` },
        // What is not in use stays as it is, so it costs nothing
        laptop: v.laptop < 0.01 ? AWAY : { transform: `translate(0 ${n(17 + (1 - clamp(v.laptop)) * 8)}) scale(${pop(v.laptop)})` },
        lens: v.lens < 0.01 ? AWAY : { transform: `translate(${n(v.rx)} ${n(v.ry)}) rotate(${n(late * 0.6 + 8)}) scale(${pop(v.lens)})` },
        ...arm('l', -1, v.lx, v.ly), ...arm('r', 1, v.rx, v.ry),
        ...Object.fromEntries(times(3, (i) => {
          const pulse = 0.78 + 0.32 * Math.max(0, Math.sin((life / 1300) * TAU - i * 1.1));
          return [`thought${i}`, v.think < 0.01 ? { r: 0 } : { cx: n(wide - 1 + i * 4.6), cy: n(top + 3 - i * 4.6 + wave(life + i * 300, 2100) * 0.8), r: pop(v.think * (1.5 + i * 1.1) * pulse) }];
        })),
        ...Object.fromEntries(times(2, (i) => {
          const beat = 0.5 + 0.5 * Math.sin((life / 760) * TAU - i * 1.4);
          return [`sound${i}`, v.hear < 0.01 ? AWAY : { transform: `translate(${n(wide + 6 + i * 3.4 + beat)} -7) rotate(-14) scale(${pop(v.hear)})`, opacity: n(0.35 + beat * 0.65) }];
        })),
        ...Object.fromEntries(times(STARS, (i) => {
          const far = state === 'done' ? clamp((time - 170 - i * 35) / 760) : 1;
          const angle = -Math.PI / 2 + (i - (STARS - 1) / 2) * 0.72;
          return [`star${i}`, { transform: `translate(${n(32 + Math.cos(angle) * (20 + easeOut(far) * 19))} ${n(32 + Math.sin(angle) * (20 + easeOut(far) * 19))}) rotate(${n(far * 90)}) scale(${n(Math.sin(far * Math.PI) * (i % 2 ? 0.75 : 1.15))})` }];
        })),
      };
    },
  };
}
