// A mark standing still, as text. The server, the first render and "Copy SVG" all use this.
import type { Attributes, MarkState, Moment, Pack, Shape, Values } from './types.ts';

/** Values that every pack has: where somebody points, and what a click does. */
export const SHARED: Values = { gazeX: 0, gazeY: 0, press: 0, wow: 0, rate: 0 };
export const START = 700; // ms of life at the start, where nobody blinks

export function stillValues(pack: Pack, state: MarkState): Values {
  const { still, act } = pack.poses[state];
  return { ...SHARED, ...pack.rest, ...act(still, START, { x: 0, y: 0 }) };
}

const write = (attributes: Attributes) => Object.entries(attributes).map(([name, value]) => ` ${name}="${value}"`).join('');

export function writeShapes(shapes: Shape[], frame: Record<string, Attributes>, isLive: boolean): string {
  return shapes.map(([tag, key, attributes = {}, children = []]) => {
    const all = { ...(key && isLive ? { 'data-k': key } : {}), ...attributes, ...(key ? frame[key] : {}) };
    return `<${tag}${write(all)}${children.length ? `>${writeShapes(children, frame, isLive)}</${tag}>` : '/>'}`;
  }).join('');
}

export function renderInside(pack: Pack, state: MarkState, id: string, isLive = false): string {
  const moment: Moment = { state, time: pack.poses[state].still, life: START, phase: 0.1 };
  return writeShapes(pack.shapes(id), pack.frame(stillValues(pack, state), moment), isLive);
}
