// Every eye is two strokes of three points, so • can turn into ^, > or ×
// without ever swapping a drawing.
import { round as n, times } from './math.ts';
import type { Values } from './types.ts';

const eye = (a: number[], b: number[], thick: number, arc = 0): Values => ({ ...Object.fromEntries([...a, ...b].map((value, i) => [`e${i}`, value])), thick, arc });
const line = (tall: number) => [0, -tall, 0, 0, 0, tall];
export const DOT = eye(line(2.7), line(2.7), 6.8);
export const WIDE = eye(line(2.9), line(2.9), 8);
export const HAPPY = eye([-4.4, 1.9, 0, -2.3, 4.4, 1.9], [-4.4, 1.9, 0, -2.3, 4.4, 1.9], 3.9, 2.2);
export const SQUEEZE = eye([-3.2, -3.7, 3, 0, -3.2, 3.7], [-3.2, -3.7, 3, 0, -3.2, 3.7], 3.9);
export const CROSS = eye([-3.5, -3.5, 0, 0, 3.5, 3.5], [-3.5, 3.5, 0, 0, 3.5, -3.5], 3.9);

// wide, the curve of the upper lip, the curve of the lower lip
export const mouth = (wide: number, upper: number, lower = upper): Values => ({ mouthWide: wide, upper, lower });
export const ASLEEP = eye([-4.2, -0.9, 0, 1.5, 4.2, -0.9], [-4.2, -0.9, 0, 1.5, 4.2, -0.9], 3.6, -1.2);

export function eyeStrokes(v: Values): [string, string] {
  const stroke = (at: number) => {
    const p = times(6, (i) => v[`e${at + i}`]);
    const curve = (from: number) => `Q${n((p[from] + p[from + 2]) / 2)} ${n((p[from + 1] + p[from + 3]) / 2 - v.arc)} ${n(p[from + 2])} ${n(p[from + 3])}`;
    return `M${n(p[0])} ${n(p[1])}${curve(0)}${curve(2)}`;
  };
  return [stroke(0), stroke(6)];
}
