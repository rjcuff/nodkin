import { STATES } from 'nodkin/ghosts';
import type { MarkState } from 'nodkin/ghosts';
import { expanded, playSound, useFlourish } from 'flourishes';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
import { useMenu } from './hooks.ts';
import { capital } from './name.ts';
import type { SitePack } from './packs.ts';

const EDGE = 12; // px between the list and the end of the screen
const GAP = 8; // px between the button and the list
const LAST = STATES.length - 1;
const chevron = { ...expanded, color: 'currentColor' };

type Props = { who: string; pack: SitePack; name: string; state: MarkState; onChange: (state: MarkState) => void };

/** Picks a state. In the list, the character acts out every one of them. */
export function StateMenu({ who, pack, name, state, onChange }: Props) {
  const id = useId();
  const [active, setActive] = useState(0);
  const [isAbove, setIsAbove] = useState(false);
  const [isByKey, setIsByKey] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const [icon, player] = useFlourish(chevron, { size: 20, sound: false });
  const { status, isOpen, open: show, close, box } = useMenu((isNow) => (isNow ? player.current.play() : player.current.turnOff({ isQuiet: true })));

  function open(byKey: boolean) {
    setActive(STATES.indexOf(state));
    setIsByKey(byKey);
    setIsAbove(false);
    show();
    playSound('tap', { force: 0.4 });
  }
  function choose(index: number) {
    onChange(STATES[index]);
    playSound('tick', { force: 0.5 });
    close();
  }

  // Up instead of down, if only that fits. If nothing fits, it goes where there is more room, and scrolls
  useLayoutEffect(() => {
    if (!isOpen || !list.current || !box.current) return;
    const { top, bottom } = box.current.getBoundingClientRect();
    const [above, below] = [top - EDGE - GAP, innerHeight - bottom - EDGE - GAP];
    const height = list.current.scrollHeight;
    setIsAbove(height > below && above > below);
    list.current.style.maxHeight = height > Math.max(above, below) ? `${Math.max(above, below)}px` : '';
    const chosen = list.current.querySelector<HTMLElement>('[aria-selected="true"]')!;
    list.current.scrollTop = chosen.offsetTop + chosen.offsetHeight + EDGE - list.current.clientHeight;
  }, [isOpen, box]);
  useEffect(() => { if (isOpen && isByKey) list.current?.children[active]?.scrollIntoView({ block: 'nearest' }); }, [isOpen, isByKey, active]);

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
    if (next !== undefined) { setIsByKey(true); setActive(next); }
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
          <ul ref={list} id={`${id}list`} role="listbox" aria-labelledby={`${id}who`} data-above={isAbove} data-instant={isByKey} data-closing={!isOpen} style={{ '--at': active } as CSSProperties}>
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
