import { CATS, Cat } from 'nodkin/cats';
import type { CatName } from 'nodkin/cats';
import { CLOUDS, Cloud } from 'nodkin/clouds';
import type { CloudName } from 'nodkin/clouds';
import { GHOSTS, Ghost } from 'nodkin/ghosts';
import type { GhostName, MarkOptions } from 'nodkin/ghosts';
import type { ComponentType } from 'react';
import { MARBLES, Marble } from 'nodkin/marbles';
import type { MarbleName } from 'nodkin/marbles';
import { pickCat } from '../src/cats/cast.ts';
import { pickCloud } from '../src/clouds/cast.ts';
import { pickGhost } from '../src/ghosts/cast.ts';
import { pickMarble } from '../src/marbles/cast.ts';

type Props = Omit<MarkOptions, 'color'> & { name: string; className?: string };

export type SitePack = {
  /** The last part of its import, and of its place on the Library page */
  id: string;
  title: string;
  /** What its component is called in code */
  tag: string;
  names: readonly string[];
  Mark: ComponentType<Props>;
  colorOf: (name: string) => string;
};

export type Picked = { pack: SitePack; name: string };

/** Every pack on the site. Add one here, and the Library shows it. */
export const PACKS: readonly SitePack[] = [
  { id: 'cats', title: 'Cats', tag: 'Cat', names: CATS, Mark: Cat as ComponentType<Props>, colorOf: (name) => pickCat(name as CatName).color },
  { id: 'clouds', title: 'Clouds', tag: 'Cloud', names: CLOUDS, Mark: Cloud as ComponentType<Props>, colorOf: (name) => pickCloud(name as CloudName).color },
  { id: 'ghosts', title: 'Ghosts', tag: 'Ghost', names: GHOSTS, Mark: Ghost as ComponentType<Props>, colorOf: (name) => pickGhost(name as GhostName).color },
  { id: 'marbles', title: 'Marbles', tag: 'Marble', names: MARBLES, Mark: Marble as ComponentType<Props>, colorOf: (name) => pickMarble(name as MarbleName).color },
];

/** Every name is only in one pack. */
export function find(name: string): Picked | null {
  const pack = PACKS.find(({ names }) => names.includes(name));
  return pack ? { pack, name } : null;
}

export const COUNT = PACKS.reduce((sum, pack) => sum + pack.names.length, 0);
