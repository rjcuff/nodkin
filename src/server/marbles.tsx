import { createServerMark } from '../createServerMark.tsx';
import { pickMarble } from '../marbles/cast.ts';
import type { MarbleName } from '../marbles/cast.ts';
import { Marble as Live } from '../react/marbles.tsx';

export * from '../shared.ts';
export { MARBLES } from '../marbles/cast.ts';
export type { MarbleProps } from '../react/marbles.tsx';
export type { MarbleName } from '../marbles/cast.ts';
export const Marble = createServerMark<{ name?: MarbleName }>(({ name }) => pickMarble(name), Live);
