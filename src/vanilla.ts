import { createVanilla } from './createVanilla.ts';
import { GHOSTS, pickGhost } from './ghosts/cast.ts';
import type { GhostName } from './ghosts/cast.ts';
import { MARBLES, pickMarble } from './marbles/cast.ts';
import type { MarbleName } from './marbles/cast.ts';

export * from './shared.ts';
export { GHOSTS, MARBLES };
export type { GhostName, MarbleName };
export type { VanillaMark } from './createVanilla.ts';

/** Every name is only in one pack. */
const isMarble = (name?: string): name is MarbleName => (MARBLES as readonly string[]).includes(name ?? '');
export const { createMark, toSvg } = createVanilla<{ name?: GhostName | MarbleName }>(({ name }) => (isMarble(name) ? pickMarble(name) : pickGhost(name)));
