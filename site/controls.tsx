import { Flourish, copied, getMuted, muted, setMuted, useFlourish } from 'flourishes';
import { github } from 'flourishes/logos';
import { useState } from 'react';
import { useCopy } from './hooks.ts';

const MUTED = 'boolings-muted';
// Private windows can refuse to remember
const recall = () => { try { return localStorage.getItem(MUTED) === 'yes'; } catch { return false; } };
const remember = (isMuted: boolean) => { try { localStorage.setItem(MUTED, isMuted ? 'yes' : 'no'); } catch { /* it still works until the page closes */ } };
setMuted(recall());

const quietMuted = { ...muted, color: 'currentColor' };

/** A copy button that keeps its width while it says "Copied". */
export function Copy({ text, children }: { text: string; children: string }) {
  const { result, copy } = useCopy();
  const [icon, player] = useFlourish(copied, { size: 22 });
  return (
    <button type="button" className="button" onClick={async () => { if (await copy(text)) player.current.play(); }}>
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
      onChange={(next) => { setMuted(next); remember(next); setIsMuted(next); }}
    />
  );
}

export function GitHub({ href }: { href: string }) {
  const [icon, player] = useFlourish(github, { size: 24 });
  return <a className="github" aria-label="GitHub" href={href} target="_blank" rel="noreferrer" onClick={() => player.current.play()}>{icon}<span>GitHub</span></a>;
}
