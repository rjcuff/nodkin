import { Ghost, STATES } from 'nodkin/ghosts';
import type { GhostName, MarkState } from 'nodkin/ghosts';
import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Copy } from './controls.tsx';
import { useSteps } from './hooks.ts';
import { ABOUT, INSTALL } from './name.ts';
import { PACKS } from './packs.ts';
import { note } from './track.ts';

const STAR_TIME = 2600; // ms before the one in the headline does something else
const STAR_STATES: MarkState[] = ['idle', 'thinking', 'searching', 'working', 'done'];
/** Everyone who can take the place in the headline. */
const EVERYONE = PACKS.flatMap((pack) => pack.names.map((name) => ({ pack, name })));
const FIRST = EVERYONE.find(({ name }) => name === 'boo')!;
const CROWD_TIME = 1700; // ms between two changes in the crowd
const CHEER_STEP = 45; // ms until the next one joins in

/** The crowd, from the back to the front: who, how far along (%), how high (% of its size), how big. */
const CROWD: [name: GhostName, x: number, y: number, size: number][] = [
  ['wisp', 5, 62, 0.8], ['baron', 17, 68, 0.8], ['posy', 29, 60, 0.76], ['ogle', 41, 72, 0.84], ['mew', 53, 64, 0.8], ['linen', 65, 72, 0.82], ['nod', 77, 62, 0.8], ['gulp', 89, 66, 0.8], ['imp', 98, 58, 0.76],
  ['echo', 0, 0, 1], ['imp', 11, 5, 0.98], ['gulp', 23, 0, 1.05], ['hazel', 35.5, 8, 1.04], ['boo', 47.5, 4, 1.1], ['nod', 59.5, 8, 1.02], ['echo', 71, 0, 1], ['baron', 82.5, 6, 1.04], ['posy', 93.5, 0, 1],
];

const FRONT = 9; // the front row starts here
/** Bubbles from the front row would cover the faces behind it. */
const statesFor = (who: number) => (who < FRONT ? STATES : STATES.filter((state) => state !== 'thinking'));

const other = <Value,>(values: readonly Value[], now: Value) => {
  const rest = values.filter((value) => value !== now);
  return rest[Math.floor(Math.random() * rest.length)];
};

export function Hero() {
  const [turn, setTurn] = useState(0);
  const [star, setStar] = useState(FIRST);
  const { pack, name } = star;
  const [states, setStates] = useState<MarkState[]>(() => CROWD.map((_, i) => statesFor(i)[(i * 3) % statesFor(i).length]));

  const swap = () => {
    const next = other(EVERYONE, star);
    setStar(next);
    note('Swap headline', { to: next.name });
  };

  const { play } = useSteps();
  /** Whoever copies the install line gets a cheer that runs through the crowd. */
  const cheer = useCallback(() => {
    // From left to right, not in the order they are drawn
    const order = CROWD.map((_, i) => i).sort((a, b) => CROWD[a][1] - CROWD[b][1]);
    play(order.map((who, turn) => [turn * CHEER_STEP, () => setStates((now) => now.map((state, i) => (i === who ? 'done' : state)))]));
  }, [play]);

  useEffect(() => {
    // Nothing changes by itself for people who want less motion
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const star = setInterval(() => setTurn((now) => now + 1), STAR_TIME);
    const crowd = setInterval(() => {
      const who = Math.floor(Math.random() * CROWD.length);
      setStates((now) => now.map((state, i) => (i === who ? other(statesFor(i), state) : state)));
    }, CROWD_TIME);
    return () => { clearInterval(star); clearInterval(crowd); };
  }, []);

  return (
    <section className="hero">
      <div className="pitch">
        <h1>Put a <button type="button" className="star" aria-label={pack.tag.toLowerCase()} onClick={swap}><pack.Mark key={name} className="mark" name={name} state={STAR_STATES[turn % STAR_STATES.length]} size="100%" interactive label="" /></button> in&nbsp;your&nbsp;machine.</h1>
        <p>{ABOUT}</p>
        <Copy text={INSTALL} what="Install line on the home page" onCopy={cheer}>{INSTALL}</Copy>
      </div>
      <div className="crowd" aria-hidden="true">
        {CROWD.map(([name, x, y, size], i) => (
          <span key={i} style={{ '--x': `${x}%`, '--y': `${y}%`, '--size': size, '--late': `${(i % 9) * 45 + (i < FRONT ? 160 : 0)}ms` } as CSSProperties}>
            <Ghost className="mark" name={name} state={states[i]} size="100%" interactive label="" />
          </span>
        ))}
      </div>
    </section>
  );
}
