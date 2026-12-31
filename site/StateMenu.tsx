import { STATES } from 'boolings/ghosts';
import type { MarkState } from 'boolings/ghosts';
import { expanded, playSound, useFlourish } from 'flourishes';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import { useSteps } from './hooks.ts';
import { capital } from './name.ts';
import type { SitePack } from './packs.ts';

const CLOSE_TIME = 130; // ms, the same as in pages.css
const EDGE = 12; // px between the list and the end of the screen
const LAST = STATES.length - 1;
const chevron = { ...expanded, color: 'currentColor' };

type Props = { who: string; pack: SitePack; name: string; state: MarkState; onChange: (state: MarkState) => void };

/** Picks a state. In the list, the character acts out every one of them. */
export function StateMenu({ who, pack, name, state, onChange }: Props) {
  const id = useId();
  const [status, setStatus] = useState<'closed' | 'open' | 'closing'>('closed');
  const [active, setActive] = useState(0);
  const [isAbove, setIsAbove] = useState(false);
  const [isByKey, setIsByKey] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [icon, player] = useFlourish(chevron, { size: 20, sound: false });
  const { play, stop } = useSteps();
  const isOpen = status === 'open';

  function open(byKey: boolean) {
    stop();
    setActive(STATES.indexOf(state));
    setIsByKey(byKey);
    setIsAbove(false);
    setStatus('open');
    player.current.play();
    playSound('tap', { force: 0.4 });
  }
  function close() {
    if (!isOpen) return;
    setStatus('closing');
    player.current.turnOff({ isQuiet: true });
    play([[CLOSE_TIME, () => setStatus('closed')]]);
  }
  function choose(index: number) {
    onChange(STATES[index]);
    playSound('tick', { force: 0.5 });
    close();
  }

  // Up instead of down, if only that fits
  useLayoutEffect(() => {
    if (!isOpen || !list.current || !box.current) return;
    const { top, bottom } = box.current.getBoundingClientRect();
    const height = list.current.offsetHeight + EDGE;
    setIsAbove(bottom + height > innerHeight && top > height);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const press = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) close(); };
    addEventListener('pointerdown', press);
    return () => removeEventListener('pointerdown', press);
  });

  function type(event: KeyboardEvent) {
    const { key } = event;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const letter = key.length === 1 && key !== ' ' ? key.toLowerCase() : '';
    if (!isOpen) {
      if (key !== 'ArrowDown' && key !== 'ArrowUp') return;
      event.preventDefault();
      open(true);
      return;
    }
    if (key === 'Tab') { close(); return; }
    const from = letter ? STATES.findIndex((_, i) => STATES[(active + 1 + i) % STATES.length].startsWith(letter)) : -1;
    const next = { ArrowDown: Math.min(LAST, active + 1), ArrowUp: Math.max(0, active - 1), Home: 0, End: LAST }[key] ?? (from >= 0 ? (active + 1 + from) % STATES.length : undefined);
    if (next !== undefined) setActive(next);
    else if (key === 'Enter' || key === ' ') choose(active);
    else if (key === 'Escape') close();
    else return;
    event.preventDefault();
  }

  return (
    <div className="pick" ref={box} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}>
      <span id={`${id}who`}>{who} is</span>
      <div className="menu">
        <button
          type="button"
          className="small"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={`${id}list`}
          aria-activedescendant={isOpen ? `${id}${active}` : undefined}
          aria-labelledby={`${id}who ${id}now`}
          onKeyDown={type}
          onClick={(event: MouseEvent<HTMLElement>) => {
            // Safari doesn't give a pressed button the focus
            event.currentTarget.focus();
            if (isOpen) close();
            else open(event.detail === 0);
          }}
        >
          <span className="stack">
            {STATES.map((one) => <span key={one} id={one === state ? `${id}now` : undefined} className="words" data-hidden={one !== state} aria-hidden={one !== state}>{capital(one)}</span>)}
          </span>
          {icon}
        </button>
        {status !== 'closed' && (
          <ul ref={list} id={`${id}list`} role="listbox" aria-labelledby={`${id}who`} data-above={isAbove} data-instant={isByKey} data-closing={!isOpen}>
            {STATES.map((one, i) => (
              // Without this, a press takes the focus away from the button
              <li key={one} id={`${id}${i}`} role="option" aria-selected={one === state} data-active={i === active} onPointerDown={(event) => event.preventDefault()} onPointerMove={() => setActive(i)} onClick={() => choose(i)}>
                <pack.Mark className="face" name={name} state={one} size={32} label="" />
                {capital(one)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
