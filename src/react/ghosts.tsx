'use client';

import { createMark } from '../createMark.tsx';
import type { MarkProps } from '../createMark.tsx';
import { pickGhost } from '../ghosts/cast.ts';
import type { GhostName } from '../ghosts/cast.ts';

// Next.js doesn't allow `export *` in a client file
export { STATES, fromChatStatus } from '../shared.ts';
export type { ChatStatus, MarkOptions, MarkState } from '../shared.ts';
export { GHOSTS } from '../ghosts/cast.ts';
export type { GhostName } from '../ghosts/cast.ts';
export type GhostProps = MarkProps & { name?: GhostName };
export const Ghost = createMark<{ name?: GhostName }>(({ name }) => pickGhost(name));
