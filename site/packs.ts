import { GHOSTS, Ghost } from 'boolings/ghosts';
import type { MarkOptions } from 'boolings/ghosts';
import type { ComponentType } from 'react';
import { MARBLES, Marble } from 'boolings/marbles';

type Props = Omit<MarkOptions, 'color'> & { name: string; className?: string };

export type SitePack = {
  /** The last part of its import, and of its place on the Library page */
  id: string;
  title: string;
  /** What its component is called in code */
  tag: string;
  names: readonly string[];
  Mark: ComponentType<Props>;
};

/** Every pack on the site. Add one here, and the Library shows it. */
export const PACKS: readonly SitePack[] = [
  { id: 'ghosts', title: 'Ghosts', tag: 'Ghost', names: GHOSTS, Mark: Ghost as ComponentType<Props> },
  { id: 'marbles', title: 'Marbles', tag: 'Marble', names: MARBLES, Mark: Marble as ComponentType<Props> },
];

export const COUNT = PACKS.reduce((sum, pack) => sum + pack.names.length, 0);
