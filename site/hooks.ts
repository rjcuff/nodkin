import { useCallback, useEffect, useRef, useState } from 'react';

/** Runs steps after some time. Starting again, or leaving the page, drops the old ones. */
export function useSteps() {
  const timers = useRef<number[]>([]);
  const stop = useCallback(() => { timers.current.forEach(clearTimeout); timers.current = []; }, []);
  const play = useCallback((steps: readonly (readonly [ms: number, step: () => void])[]) => {
    stop();
    timers.current = steps.map(([ms, step]) => window.setTimeout(step, ms));
  }, [stop]);
  useEffect(() => stop, [stop]);
  return { play, stop };
}

/** Gets a new value a little later. With another delay for everybody in a grid, a change goes through it like a wave. */
export function useLate<Value>(value: Value, delay: number) {
  const [late, setLate] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setLate(value), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return late;
}

export type CopyResult = 'done' | 'failed' | null;

export function useCopy() {
  const [result, setResult] = useState<CopyResult>(null);
  const { play } = useSteps();
  const copy = useCallback(async (text: string) => {
    let next: CopyResult = 'done';
    try { await navigator.clipboard.writeText(text); } catch { next = 'failed'; }
    setResult(next);
    play([[1500, () => setResult(null)]]);
    return next === 'done';
  }, [play]);
  return { result, copy };
}

/** On a phone the rail is a row that scrolls sideways. This keeps the chosen one in view. */
export function useRail(chosen: string) {
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = rail.current;
    const one = row?.querySelector<HTMLElement>('[aria-pressed="true"], [aria-current="true"]');
    if (row && one) row.scrollTo({ left: one.offsetLeft - (row.clientWidth - one.offsetWidth) / 2, behavior: 'smooth' });
  }, [chosen]);
  return rail;
}

/** The section you are reading: the last one whose top is in the upper third of the screen. */
export function useSection(ids: readonly string[]) {
  const [section, setSection] = useState(ids[0]);
  useEffect(() => {
    // The page wasn't there yet when the browser looked for the #part of the address
    let asked = location.hash.slice(1);
    if (asked) document.getElementById(asked)?.scrollIntoView();
    const look = () => {
      // The last parts can't reach the top, so a part you asked for wins until you scroll by hand
      if (ids.includes(asked)) { setSection(asked); return; }
      const isEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      const passed = ids.filter((id) => document.getElementById(id)!.getBoundingClientRect().top < innerHeight / 3);
      setSection(isEnd ? ids[ids.length - 1] : passed[passed.length - 1] ?? ids[0]);
    };
    const ask = () => { asked = location.hash.slice(1); look(); };
    const forget = () => { asked = ''; };
    const BY_HAND = ['wheel', 'touchmove', 'keydown', 'pointerdown'];
    look();
    addEventListener('hashchange', ask);
    BY_HAND.forEach((name) => addEventListener(name, forget, { passive: true }));
    addEventListener('scroll', look, { passive: true });
    addEventListener('resize', look);
    return () => { removeEventListener('scroll', look); removeEventListener('resize', look); removeEventListener('hashchange', ask); BY_HAND.forEach((name) => removeEventListener(name, forget)); };
  }, [ids]);
  return section;
}
