export const STATES = ['idle', 'listening', 'thinking', 'searching', 'working', 'done', 'error'] as const;
export type MarkState = (typeof STATES)[number];

export type Values = Record<string, number>;
export type Look = { x: number; y: number };
export type Attributes = Record<string, string | number>;

/** One SVG element: [tag, key, attributes, children]. The key is how a frame finds it, or '' if it never moves. */
export type Shape = [tag: string, key: string, attributes?: Attributes, children?: Shape[]];

export type Moment = {
  state: MarkState;
  /** ms in this state */
  time: number;
  /** ms since the start. Never goes back */
  life: number;
  /** Turns, adds up at the speed of the value `rate`. Never jumps */
  phase: number;
};

export type Pose = {
  /** The moment that looks best standing still, in ms */
  still: number;
  /** Where everything wants to be. Springs follow it */
  act: (time: number, life: number, look: Look) => Values;
};

export type Pack = {
  name: string;
  /** The one color you would give it */
  color: string;
  rest: Values;
  /** [bounces a second, grip]. Less grip swings longer, 1 doesn't swing */
  feel: Record<string, readonly [number, number]> & { other: readonly [number, number] };
  poses: Record<MarkState, Pose>;
  shapes: (id: string) => Shape[];
  frame: (values: Values, moment: Moment) => Record<string, Attributes>;
};
