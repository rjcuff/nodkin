// Moves marks. A pose says where everything wants to be, and springs follow it,
// so a state can change at any moment and nothing ever jumps.
import { turnsFor } from './crowd.ts';
import { clamp } from './math.ts';
import { SHARED, START, stillValues } from './still.ts';
import type { Attributes, Look, MarkState, Pack, Values } from './types.ts';

const STEP = 0.0085; // seconds. Small steps, so a slow frame can't break a spring
const LONGEST_FRAME = 0.05; // seconds
const GAZE_REACH = 260; // px. This far away, the eyes are all the way to the side
const WHOLE_TURNS = ['spin', 'flip']; // values where 1 is all the way around
const WOW_TIME = 620; // ms of surprise after a click
const CALM_AFTER = 1200; // ms in the idle state until the springs have come to rest
const SHARED_FEEL: Record<string, readonly [number, number]> = { gazeX: [3.4, 0.8], gazeY: [3.4, 0.8], press: [3.1, 0.24], wow: [6, 0.7], rate: [1.6, 1] };

type Runner = { seat: number; waited: number; width: number; isCalm: () => boolean; move: (seconds: number) => void; point: (event: PointerEvent) => void; isInteractive: boolean };
const running = new Set<Runner>();
const pointed = new Set<Runner>();
let frame = 0;
let last = 0;
let count = 0; // frames
let seats = 0;

function tick(now: number) {
  const seconds = Math.min(LONGEST_FRAME, Math.max(0, now - last) / 1000);
  last = now;
  count += 1;
  const isTouch = running.size > 1 && matchMedia('(pointer: coarse)').matches;
  running.forEach((runner) => {
    runner.waited += seconds;
    const turns = runner.isCalm() ? turnsFor(running.size, runner.width, isTouch) : 1;
    if ((count + runner.seat) % turns) return;
    runner.move(runner.waited);
    runner.waited = 0;
  });
  frame = running.size ? requestAnimationFrame(tick) : 0;
}
function run(runner: Runner) {
  if (!running.has(runner)) runner.waited = 0;
  running.add(runner);
  if (frame) return;
  last = performance.now();
  frame = requestAnimationFrame(tick);
}

// One listener for all marks on the page
const onPoint = (event: PointerEvent) => pointed.forEach((runner) => runner.point(event));
function watchPointer(runner: Runner, isOn: boolean) {
  if (isOn) pointed.add(runner);
  else pointed.delete(runner);
  if (pointed.size) addEventListener('pointermove', onPoint, { passive: true });
  else removeEventListener('pointermove', onPoint);
}

export type LiveOptions = { state: MarkState; interactive: boolean };
export type Live = { set: (options: Partial<LiveOptions>) => void; poke: () => void; stop: () => void };

/** Brings an <svg> to life that renderInside has filled. */
export function bringToLife(svg: SVGSVGElement, pack: Pack, options: LiveOptions): Live {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const parts = new Map([...svg.querySelectorAll<SVGElement>('[data-k]')].map((part) => [part.dataset.k!, part]));
  const written = new Map<string, string | number>();
  let { state } = options;
  let values: Values = stillValues(pack, state);
  let speed: Values = {};
  let time = pack.poses[state].still;
  let life = START;
  let phase = 0.1;
  let look: Look = { x: 0, y: 0 };
  let isPressed = false;
  let wowUntil = 0;
  let isSeen = true;

  function paint() {
    const next: Record<string, Attributes> = pack.frame(values, { state, time, life, phase });
    for (const key in next) {
      const part = parts.get(key);
      if (!part) continue;
      for (const name in next[key]) {
        const place = `${key} ${name}`;
        const value = next[key][name];
        if (written.get(place) === value) continue;
        written.set(place, value);
        part.setAttribute(name, String(value));
      }
    }
  }

  function move(seconds: number) {
    time += seconds * 1000;
    life += seconds * 1000;
    const target: Values = {
      ...SHARED, ...pack.rest, ...pack.poses[state].act(time, life, look),
      gazeX: look.x, gazeY: look.y, press: isPressed ? 0.16 : 0, wow: life < wowUntil ? 1 : 0,
    };
    for (let left = seconds; left > 0; left -= STEP) {
      const small = Math.min(STEP, left);
      for (const name in target) {
        const [bounces, grip] = pack.feel[name] ?? SHARED_FEEL[name] ?? pack.feel.other;
        const pull = Math.PI * 2 * bounces;
        speed[name] = (speed[name] ?? 0) + (pull * pull * (target[name] - values[name]) - 2 * grip * pull * (speed[name] ?? 0)) * small;
        values[name] += speed[name] * small;
      }
    }
    phase += values.rate * seconds;
    paint();
  }

  const runner: Runner = {
    seat: seats++,
    waited: 0,
    width: Infinity,
    isCalm: () => state === 'idle' && time > CALM_AFTER && !isPressed && life > wowUntil + CALM_AFTER,
    isInteractive: false,
    move,
    point({ clientX, clientY }) {
      const box = svg.getBoundingClientRect();
      const [x, y] = [clientX - box.x - box.width / 2, clientY - box.y - box.height / 2];
      const far = Math.hypot(x, y) || 1;
      const amount = clamp(far / GAZE_REACH) ** 0.6;
      look = { x: (x / far) * amount, y: (y / far) * amount };
    },
  };

  /** Straight to the best still picture, for people who want less motion. */
  function settle() {
    values = stillValues(pack, state);
    speed = {};
    time = pack.poses[state].still;
    paint();
  }

  function update() {
    if (calm.matches) { running.delete(runner); settle(); }
    else if (isSeen) run(runner);
    else running.delete(runner);
  }

  function poke() {
    if (calm.matches) return;
    speed.press = (speed.press ?? 0) + 4.2;
    wowUntil = life + WOW_TIME;
  }
  const press = () => { isPressed = true; poke(); };
  const release = () => { isPressed = false; };

  function setInteractive(isOn: boolean) {
    if (isOn === runner.isInteractive) return;
    runner.isInteractive = isOn;
    watchPointer(runner, isOn);
    const change = isOn ? 'addEventListener' : 'removeEventListener';
    svg[change]('pointerdown', press);
    window[change]('pointerup', release);
    window[change]('pointercancel', release);
    if (!isOn) { look = { x: 0, y: 0 }; isPressed = false; }
  }

  paint();
  const watcher = new IntersectionObserver((entries) => {
    const entry = entries[entries.length - 1];
    isSeen = entry.isIntersecting;
    runner.width = entry.boundingClientRect.width;
    update();
  });
  watcher.observe(svg);
  calm.addEventListener('change', update);
  setInteractive(options.interactive);

  return {
    set(next) {
      if (next.state !== undefined && next.state !== state) {
        state = next.state;
        time = 0;
        // A whole turn looks like no turn, so it doesn't have to turn all the way back
        for (const name of WHOLE_TURNS) if (name in values) values[name] -= Math.round(values[name]);
      }
      if (next.interactive !== undefined) setInteractive(next.interactive);
      if (calm.matches) settle();
    },
    poke,
    stop() {
      running.delete(runner);
      setInteractive(false);
      watcher.disconnect();
      calm.removeEventListener('change', update);
    },
  };
}
