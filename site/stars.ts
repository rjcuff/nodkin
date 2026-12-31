import { useEffect, useState } from 'react';
import { NAME } from './name.ts';

const KEY = 'nodkin-stars';
const FRESH = 60 * 60 * 1000; // ms. GitHub answers 60 questions an hour without a login
type Known = { count: number; at: number };

function recall(): Known | null {
  try {
    const known = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Known | null;
    return Number.isInteger(known?.count) ? known : null;
  } catch { return null; }
}

async function ask(): Promise<number | null> {
  const known = recall();
  if (known && Date.now() - known.at < FRESH) return known.count;
  try {
    const answer = await fetch(`https://api.github.com/repos/rjcuff/${NAME}`);
    const { stargazers_count: count } = (await answer.json()) as { stargazers_count?: unknown };
    if (!answer.ok || !Number.isInteger(count)) return known?.count ?? null;
    try { localStorage.setItem(KEY, JSON.stringify({ count, at: Date.now() })); } catch { /* it asks again next time */ }
    return count as number;
  } catch { return known?.count ?? null; }
}

let asked: Promise<number | null> | undefined;

/** How many stars the repo has. null until GitHub answers, and when it doesn't. */
export function useStars(): number | null {
  const [count, setCount] = useState(() => recall()?.count ?? null);
  useEffect(() => {
    let isHere = true;
    asked ??= ask();
    void asked.then((next) => { if (isHere && next !== null) setCount(next); });
    return () => { isHere = false; };
  }, []);
  return count;
}

/** 950, then 1.2k */
export const short = (count: number): string => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(count).toLowerCase();
