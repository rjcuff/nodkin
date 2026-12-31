import { createServerMark } from '../createServerMark.tsx';
import { pickGhost } from '../ghosts/cast.ts';
import type { GhostName } from '../ghosts/cast.ts';
import { Ghost as Live } from '../react/ghosts.tsx';

export * from '../shared.ts';
export { GHOSTS } from '../ghosts/cast.ts';
export type { GhostProps } from '../react/ghosts.tsx';
export type { GhostName } from '../ghosts/cast.ts';
export const Ghost = createServerMark<{ name?: GhostName }>(({ name }) => pickGhost(name), Live);
