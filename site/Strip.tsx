import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import type { PointerEvent } from 'react';
import { wantsLessMotion } from './hooks.ts';
import { capital } from './name.ts';
import type { Picked } from './packs.ts';

const STEP = 50; // px from one character to the next
const BOUNCES = 2.6; // a second
const GRIP = 0.78;
const DRAG_FROM = 6; // px. Less than this is a press
const THROW = 0.16; // seconds that a throw keeps going
const LONGEST_FRAME = 0.032; // seconds

/** The short way around, from -half to half. */
export const around = (steps: number, amount: number): number => steps - amount * Math.round(steps / amount);

type Props = Picked & { onPick: (picked: Picked) => void };

/** All characters of a pack in a row without an end. The chosen one is always in the middle. */
export function Strip({ pack, name, onPick }: Props) {
  const { names } = pack;
  const index = names.indexOf(name);
  const row = useRef<HTMLDivElement>(null);
  const at = useRef(index); // where the middle is, in characters. It only ever goes on, and never starts over
  const speed = useRef(0);
  const frame = useRef(0);
  const drag = useRef<{ x: number; from: number; last: number; time: number; isMoving: boolean } | null>(null);
  const wasDragged = useRef(false);

  const place = useCallback(() => {
    [...row.current!.children].forEach((one, i) => {
      const steps = around(i - at.current, names.length);
      (one as HTMLElement).style.transform = `translateX(${(steps * STEP).toFixed(2)}px)`;
      (one as HTMLElement).style.visibility = Math.abs(steps) > names.length / 2 - 1 ? 'hidden' : '';
    });
  }, [names]);

  const goTo = useCallback((goal: number) => {
    cancelAnimationFrame(frame.current);
    const to = at.current + around(goal - at.current, names.length);
    if (wantsLessMotion()) { at.current = to; speed.current = 0; place(); return; }
    let last = performance.now();
    const move = (now: number) => {
      const seconds = Math.min(LONGEST_FRAME, Math.max(0, now - last) / 1000);
      last = now;
      const pull = Math.PI * 2 * BOUNCES;
      speed.current += (pull * pull * (to - at.current) - 2 * GRIP * pull * speed.current) * seconds;
      at.current += speed.current * seconds;
      const isThere = Math.abs(to - at.current) < 0.002 && Math.abs(speed.current) < 0.02;
      if (isThere) { at.current = to; speed.current = 0; }
      place();
      if (!isThere) frame.current = requestAnimationFrame(move);
    };
    frame.current = requestAnimationFrame(move);
  }, [names, place]);

  useLayoutEffect(place, [place]);
  useEffect(() => {
    goTo(index);
    // The arrow keys take the focus along
    if (row.current!.contains(document.activeElement)) (row.current!.children[index] as HTMLElement).focus({ preventScroll: true });
    return () => cancelAnimationFrame(frame.current);
  }, [index, goTo]);

  function press(event: PointerEvent) {
    if (event.button) return;
    wasDragged.current = false;
    drag.current = { x: event.clientX, from: at.current, last: event.clientX, time: event.timeStamp, isMoving: false };
  }
  function pull(event: PointerEvent) {
    const now = drag.current;
    if (!now) return;
    if (!event.buttons) { release(event); return; } // let go outside of the row
    if (!now.isMoving) {
      if (Math.abs(event.clientX - now.x) < DRAG_FROM) return;
      row.current!.setPointerCapture(event.pointerId);
      cancelAnimationFrame(frame.current);
      wasDragged.current = true;
      // The row may have moved since the press
      drag.current = { x: event.clientX, from: at.current, last: event.clientX, time: event.timeStamp, isMoving: true };
      return;
    }
    const seconds = Math.max(1, event.timeStamp - now.time) / 1000;
    speed.current = speed.current * 0.6 + ((now.last - event.clientX) / STEP / seconds) * 0.4;
    drag.current = { ...now, last: event.clientX, time: event.timeStamp };
    at.current = now.from + (now.x - event.clientX) / STEP;
    place();
  }
  function release(event: PointerEvent) {
    const now = drag.current;
    drag.current = null;
    if (!now?.isMoving) return;
    if (event.timeStamp - now.time > 80) speed.current = 0; // it stood still before it was let go
    // Further than half the row, the short way would be backwards
    const furthest = names.length / 2 - 1;
    const goal = Math.round(at.current + Math.max(-furthest, Math.min(furthest, speed.current * THROW)));
    const next = ((goal % names.length) + names.length) % names.length;
    if (next === index) goTo(index);
    else onPick({ pack, name: names[next] });
  }

  return (
    <div className="strip" ref={row} onPointerDown={press} onPointerMove={pull} onPointerUp={release} onPointerCancel={release}>
      {names.map((one) => (
        <button key={one} type="button" aria-label={capital(one)} aria-pressed={one === name} tabIndex={one === name ? 0 : -1} onClick={(event) => { if (!event.detail || !wasDragged.current) onPick({ pack, name: one }); }}>
          <pack.Mark className="mark" name={one} size={32} label="" />
        </button>
      ))}
    </div>
  );
}
