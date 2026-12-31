// Many marks on one page take turns while they are idle, so a phone keeps up.
// Whoever is busy or being touched always moves at full speed.
const CROWD = 12; // up to this many, everybody moves in every frame
const SMALL = 64; // px. On a small mark, nobody sees the steps

/** One out of how many frames an idle mark moves in. */
export function turnsFor(count: number, width: number, isTouch: boolean): number {
  if (count <= CROWD) return 1;
  return (width <= SMALL ? 2 : 1) * (isTouch ? 2 : 1);
}
