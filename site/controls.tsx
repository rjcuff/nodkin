import { Flourish, copied, dimmed, getMuted, muted, setMuted, useFlourish } from 'flourishes';
import { github } from 'flourishes/logos';
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ComponentProps } from 'react';
import { useCopy } from './hooks.ts';
import { short, useStars } from './stars.ts';
import { note } from './track.ts';

const MUTED = 'nodkin-muted';
const THEME = 'nodkin-theme'; // index.html reads it too, before the first paint
const PAGE = { dark: '#000000', light: '#ffffff' };
// Private windows can refuse to remember
const recall = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const remember = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* it still works until the page closes */ } };
setMuted(recall(MUTED) === 'yes');

const STAR = 'M8 .9c.4 0 .8.2 1 .6l1.700 3.500 3.900.600c.9.100 1.300 1.200.600 1.900l-2.800 2.700.700 3.800c.100.900-.800 1.600-1.600 1.200L8 13.400l-3.500 1.800c-.800.400-1.700-.300-1.600-1.200l.700-3.800L.800 7.500c-.700-.700-.300-1.800.600-1.900l3.900-.600L7 1.500c.200-.400.600-.600 1-.600Z';
const quietMuted = { ...muted, color: 'currentColor' };
const quietDimmed = { ...dimmed, color: 'currentColor' };

type CopyProps = { text: string; what: string; className?: string; onCopy?: () => void; children: string };

/** A copy button that keeps its width while it says "Copied". */
export function Copy({ text, what, className = 'button', onCopy, children }: CopyProps) {
  const { result, copy } = useCopy();
  const [icon, player] = useFlourish(copied, { size: 22 });
  return (
    <button type="button" className={className} onClick={async () => { if (await copy(text)) { player.current.play(); note('Copy', { what }); onCopy?.(); } }}>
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
      onChange={(next) => { setMuted(next); remember(MUTED, next ? 'yes' : 'no'); note('Sound', { is: next ? 'off' : 'on' }); setIsMuted(next); }}
    />
  );
}

type GitHubProps = Omit<ComponentProps<'a'>, 'children' | 'onClick'> & { href: string; hasWord?: boolean };

/** A link to the repo with its number of stars. */
export function GitHub({ href, hasWord = false, className = 'github', ...props }: GitHubProps) {
  const [icon] = useFlourish(github, { size: 24 });
  const stars = useStars();
  const label = stars === null ? 'Star on GitHub' : `Star on GitHub, ${stars} ${stars === 1 ? 'star' : 'stars'} so far`;
  return (
    <a {...props} className={className} aria-label={label} href={href} target="_blank" rel="noreferrer" onClick={() => { note('GitHub', { from: hasWord ? 'footer' : 'navbar' }); }}>
      {icon}
      {(hasWord || stars === null) && <span>Star</span>}
      {stars !== null && <span className="count"><svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><path d={STAR} /></svg><span className="digits">{[...short(stars)].map((digit, i) => <span key={i} data-digit={digit} style={{ '--late': `${i * 45}ms` } as CSSProperties}>{digit}</span>)}</span></span>}
    </a>
  );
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
    note('Theme', { is: theme });
    const box = spot.current!.getBoundingClientRect();
    document.documentElement.style.setProperty('--from', `${box.x + box.width / 2}px ${box.y + box.height / 2}px`);
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(() => paint(theme));
    else paint(theme);
  };
  return <span ref={spot}><Flourish of={quietDimmed} className="icon" size={24} label="Dark mode" aria-pressed={isDark} isOn={isDark} onChange={change} /></span>;
}
