'use client';

import { createMark } from '../createMark.tsx';
import type { MarkProps } from '../createMark.tsx';
import { pickMarble } from '../marbles/cast.ts';
import type { MarbleName } from '../marbles/cast.ts';

// Next.js doesn't allow `export *` in a client file
export { STATES, fromChatStatus } from '../shared.ts';
export type { ChatStatus, MarkOptions, MarkState } from '../shared.ts';
export { MARBLES } from '../marbles/cast.ts';
export type { MarbleName } from '../marbles/cast.ts';
export type MarbleProps = MarkProps & { name?: MarbleName };
export const Marble = createMark<{ name?: MarbleName }>(({ name }) => pickMarble(name));
