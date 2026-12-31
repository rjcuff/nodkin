import { Flourish, copied, dimmed, getMuted, muted, setMuted, useFlourish } from 'flourishes';
import { github } from 'flourishes/logos';
import { useEffect, useRef, useState } from 'react';
import { useCopy } from './hooks.ts';

const MUTED = 'nodkin-muted';
const THEME = 'nodkin-theme'; // index.html reads it too, before the first paint
const PAGE = { dark: '#000000', light: '#ffffff' };
// Private windows can refuse to remember
const recall = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const remember = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* it still works until the page closes */ } };
setMuted(recall(MUTED) === 'yes');

const quietMuted = { ...muted, color: 'currentColor' };
const quietDimmed = { ...dimmed, color: 'currentColor' };

/** A copy button that keeps its width while it says "Copied". */
export function Copy({ text, onCopy, children }: { text: string; onCopy?: () => void; children: string }) {
  const { result, copy } = useCopy();
  const [icon, player] = useFlourish(copied, { size: 22 });
  return (
    <button type="button" className="button" onClick={async () => { if (await copy(text)) { player.current.play(); onCopy?.(); } }}>
      <span className="stack">
        <span className="words" data-hidden={result !== null}>{children}</span>
        <span className="words" data-hidden={result === null} role="status">{result === 'failed' ? 'Can’t copy' : result && 'Copied'}</span>
      </span>
      {icon}
    </button>
  );
}

export function Sound() {
  const [isMuted, setIsMuted] = useState(getMuted);
  return (
    <Flourish
      of={quietMuted}
      className="icon"
      size={24}
      label="Mute sounds"
      aria-pressed={isMuted}
      isOn={isMuted}
      onChange={(next) => { setMuted(next); remember(MUTED, next ? 'yes' : 'no'); setIsMuted(next); }}
    />
  );
}

export function GitHub({ href }: { href: string }) {
  const [icon, player] = useFlourish(github, { size: 24 });
  return <a className="github" aria-label="Star on GitHub" href={href} target="_blank" rel="noreferrer" onClick={() => player.current.play()}>{icon}<span>Star</span></a>;
}

const paint = (theme: keyof typeof PAGE) => {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', PAGE[theme]);
};

/** Dark or light. The new theme grows out of the button, where the browser can do that. */
export function Theme() {
  const [isDark, setIsDark] = useState(() => document.documentElement.dataset.theme !== 'light');
  const spot = useRef<HTMLSpanElement>(null);
  useEffect(() => paint(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'), []);
  const change = (next: boolean) => {
    const theme = next ? 'dark' : 'light';
    setIsDark(next);
    remember(THEME, theme);
    const box = spot.current!.getBoundingClientRect();
    document.documentElement.style.setProperty('--from', `${box.x + box.width / 2}px ${box.y + box.height / 2}px`);
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(() => paint(theme));
    else paint(theme);
  };
  return <span ref={spot}><Flourish of={quietDimmed} className="icon" size={24} label="Dark mode" aria-pressed={isDark} isOn={isDark} onChange={change} /></span>;
}
