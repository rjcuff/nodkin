import { Ghost, STATES } from 'nodkin/ghosts';
import type { GhostName, MarkState } from 'nodkin/ghosts';
import { Marble } from 'nodkin/marbles';
import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { GitHub } from './controls.tsx';
import { useSeen, useSteps, wantsLessMotion } from './hooks.ts';
import { GITHUB, NAME } from './name.ts';
import { Link } from './router.tsx';

/** They look over the letters: who, how far along (%), how big (of a letter), and how far they lean. */
const PEEKING: [name: GhostName, x: number, size: number, lean: number][] = [['hazel', 9, 0.5, -7], ['gulp', 45, 0.52, 4], ['echo', 67.5, 0.42, 5], ['imp', 92, 0.48, 8]];
const COUNT = PEEKING.length + 2; // the o and the dot on the i are marbles
const STEP = 60; // ms until the next one joins in
const DANCE = 2400; // ms
const CHANGE_TIME = 1900; // ms between two changes

/** The name of the library, with the characters in it. A star makes them dance. */
export function Footer() {
  const [word, isSeen] = useSeen<HTMLDivElement>();
  const [states, setStates] = useState<MarkState[]>(() => Array.from({ length: COUNT }, () => 'idle'));
  const [isDancing, setIsDancing] = useState(false);
  const { play } = useSteps();

  const all = useCallback((state: MarkState, from = 0) => states.map((_, i) => [from + i * STEP, () => setStates((now) => now.map((one, k) => (k === i ? state : one)))] as const), [states.length]);
  const dance = () => { setIsDancing(true); play(all('done')); };
  const rest = () => { setIsDancing(false); play(all('idle')); };

  // They come up, cheer, and calm down again
  useEffect(() => { if (isSeen) play([...all('done', 250), ...all('idle', DANCE)]); }, [all, isSeen, play]);
  useEffect(() => {
    if (!isSeen || isDancing || wantsLessMotion()) return undefined;
    const timer = setInterval(() => {
      const who = Math.floor(Math.random() * COUNT);
      const next = STATES[Math.floor(Math.random() * STATES.length)];
      setStates((now) => now.map((one, i) => (i === who ? next : one)));
    }, CHANGE_TIME);
    return () => clearInterval(timer);
  }, [isDancing, isSeen]);

  return (
    <footer className="footer">
      <div className="ask">
        <p>Stars make them dance.</p>
        <GitHub className="button" hasWord href={GITHUB} onPointerEnter={dance} onPointerLeave={rest} onFocus={dance} onBlur={rest} />
      </div>
      <nav aria-label="More">
        <Link href="/library">Library</Link>
        <Link href="/docs">Docs</Link>
        <a href={`https://www.npmjs.com/package/${NAME}`} target="_blank" rel="noreferrer">npm</a>
      </nav>
      <p className="maker">By <a href="https://ryancuff.com" target="_blank" rel="noreferrer">Ryan Cuff</a>, who also makes <a href="https://flourishes.dev" target="_blank" rel="noreferrer">Flourishes</a></p>
      <div className="giant" ref={word} data-seen={isSeen} aria-hidden="true">
        {PEEKING.map(([name, x, size, lean], i) => (
          <span key={name} className="peek" style={{ '--x': `${x}%`, '--size': size, '--lean': `${lean}deg`, '--late': `${i * 80}ms` } as CSSProperties}><Ghost className="mark" name={name} state={states[i + 2]} size="100%" interactive label="" /></span>
        ))}
        <b>n</b>
        <span className="o"><Marble className="mark" name="lagoon" state={states[0]} size="100%" interactive label="" /></span>
        <b>d</b><b>k</b>
        <b className="i">ı<span className="dot"><Marble className="mark" name="berry" state={states[1]} size="100%" interactive label="" /></span></b>
        <b>n</b>
      </div>
    </footer>
  );
}
