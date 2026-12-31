import { useCallback, useEffect, useRef, useState } from 'react';
import type { FocusEvent } from 'react';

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

const MENU_CLOSE_TIME = 130; // ms, the same as in menus.css

/** Opens and closes something that floats: a press outside, Escape or leaving it with Tab closes it. */
export function useMenu(onChange?: (isOpen: boolean) => void) {
  const [status, setStatus] = useState<'closed' | 'open' | 'closing'>('closed');
  const box = useRef<HTMLDivElement>(null);
  const isPressing = useRef(false);
  const { play, stop } = useSteps();
  const isOpen = status === 'open';
  const open = () => { stop(); setStatus('open'); onChange?.(true); };
  const close = () => {
    if (!isOpen) return;
    setStatus('closing');
    onChange?.(false);
    play([[MENU_CLOSE_TIME, () => setStatus('closed')]]);
  };
  useEffect(() => {
    if (!isOpen) return undefined;
    const press = (event: PointerEvent) => {
      isPressing.current = Boolean(box.current?.contains(event.target as Node));
      if (!isPressing.current) close();
    };
    const type = () => { isPressing.current = false; };
    addEventListener('pointerdown', press);
    addEventListener('keydown', type, true);
    return () => { removeEventListener('pointerdown', press); removeEventListener('keydown', type, true); };
  });
  // Safari never gives a pressed link the focus, so a press inside also takes it away. Closing then would swallow the press
  const leave = (event: FocusEvent) => { if (!isPressing.current && !box.current?.contains(event.relatedTarget)) close(); };
  return { status, isOpen, open, close, leave, box };
}

export const wantsLessMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Is it on the screen? Stays true once it was. */
export function useSeen<Part extends Element>(share = 0.25) {
  const part = useRef<Part>(null);
  const [isSeen, setIsSeen] = useState(false);
  useEffect(() => {
    if (!part.current) return undefined;
    const watcher = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) { setIsSeen(true); watcher.disconnect(); } }, { threshold: share });
    watcher.observe(part.current);
    return () => watcher.disconnect();
  }, [share]);
  return [part, isSeen] as const;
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
