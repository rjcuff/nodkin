import { CATS, pickCat } from './cats/cast.ts';
import type { CatName } from './cats/cast.ts';
import { CLOUDS, pickCloud } from './clouds/cast.ts';
import type { CloudName } from './clouds/cast.ts';
import { createVanilla } from './createVanilla.ts';
import { GHOSTS, pickGhost } from './ghosts/cast.ts';
import type { GhostName } from './ghosts/cast.ts';
import { MARBLES, pickMarble } from './marbles/cast.ts';
import type { MarbleName } from './marbles/cast.ts';

export * from './shared.ts';
export { CATS, CLOUDS, GHOSTS, MARBLES };
export type { CatName, CloudName, GhostName, MarbleName };
export type { VanillaMark } from './createVanilla.ts';

/** Every name is only in one pack. */
const isCat = (name?: string): name is CatName => (CATS as readonly string[]).includes(name ?? '');
const isCloud = (name?: string): name is CloudName => (CLOUDS as readonly string[]).includes(name ?? '');
const isMarble = (name?: string): name is MarbleName => (MARBLES as readonly string[]).includes(name ?? '');
export const { createMark, toSvg } = createVanilla<{ name?: CatName | CloudName | GhostName | MarbleName }>(({ name }) => {
  if (isCat(name)) return pickCat(name);
  if (isCloud(name)) return pickCloud(name);
  return isMarble(name) ? pickMarble(name) : pickGhost(name);
});
