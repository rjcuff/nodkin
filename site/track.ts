import { inject, track } from '@vercel/analytics';

/** Counts visits, without cookies. Only on the real site, so working on it doesn't count. */
export function startCounting(): void {
  if (import.meta.env.PROD) inject();
}

/** Counts something a person did, like copying the install line. Vercel's plan allows two details for each. */
export const note = (what: string, details?: Record<string, string>): void => track(what, details);
