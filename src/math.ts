export const TAU = Math.PI * 2;
export const round = (value: number) => Math.round(value * 100) / 100;
export const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const times = <T>(amount: number, make: (index: number) => T): T[] => Array.from({ length: amount }, (_, index) => make(index));
export const wave = (life: number, ms: number) => Math.sin((life / ms) * TAU);

/** Shut for a moment, now and then twice. 1 is open. */
export function blink(life: number, every = 4200) {
  const time = life % every;
  const isDouble = Math.floor(life / every) % 3 === 2;
  return time > every - 130 || (isDouble && time > every - 420 && time < every - 290) ? 0.08 : 1;
}

/** A short, firm no. */
export const shake = (time: number, size: number) => Math.sin(time / 27) * size * Math.exp(-time / 150);
