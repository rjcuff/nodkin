// Many marks on one page take turns, so a phone keeps up.
// Whoever just changed or is being touched always moves in every frame.
const CROWD = 12; // up to this many, everybody moves in every frame
const SMALL = 64; // px. On a small mark, nobody sees the steps

/** One out of how many frames an idle mark moves in, with this many on the page. */
export function idleTurns(count: number, width: number, isTouch: boolean): number {
  if (count <= CROWD) return 1;
  return (width <= SMALL ? 2 : 1) * (isTouch ? 2 : 1);
}

/** The same for a mark that is doing something. They only share if they are a crowd on their own. */
export const busyTurns = (busy: number, isTouch: boolean): number => (busy > CROWD && isTouch ? 2 : 1);
