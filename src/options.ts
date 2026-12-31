import { STATES } from './types.ts';
import type { MarkState } from './types.ts';

export type MarkOptions = {
  /** What your AI is doing. Default: idle */
  state?: MarkState;
  /** px, or any CSS length. Default: 24 */
  size?: number | string;
  /** The eyes follow the pointer, and a click squashes it */
  interactive?: boolean;
  /** What a screen reader says. Default: the state. Use "" next to text that says the same */
  label?: string;
};

export const SIZE = 24;
export const readState = (state: MarkState = 'idle'): MarkState => (STATES.includes(state) ? state : 'idle');
export const labelOf = (state: MarkState) => state[0].toUpperCase() + state.slice(1);

/** The attributes of the <svg>, apart from its size. */
export const rootOf = (state: MarkState, label = labelOf(state)) => ({
  viewBox: '0 0 64 64',
  overflow: 'visible',
  ...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const }),
});

/** Numbers go in attributes. Safari doesn't read CSS like var() there, so text goes in the style. */
export const sizeOf = (size: number | string) => (typeof size === 'number' ? { width: size, height: size } : {});
export const sizeStyleOf = (size: number | string) => (typeof size === 'number' ? {} : { width: size, height: size });
