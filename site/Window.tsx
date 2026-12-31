import { STATES } from 'nodkin/ghosts';
import type { MarkState } from 'nodkin/ghosts';
import { Flourish, dimmed, downloaded, playSound, played } from 'flourishes';
import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
import { colored } from './Code.tsx';
import { Copy } from './controls.tsx';
import { drawingOf, saveOne, savePng } from './files.ts';
import { useSteps, wantsLessMotion } from './hooks.ts';
import { NAME, capital } from './name.ts';
import type { Picked } from './packs.ts';
import { Strip, around } from './Strip.tsx';
import { note } from './track.ts';

const SIZES = [16, 24, 32, 48] as const;
const SHOW_TIME = 1500; // ms for every state while it shows them all
const FLY = { duration: 620, easing: 'linear(0, 0.036 4%, 0.279 12%, 0.62 20%, 0.904 28%, 1.03 36%, 1.05 43%, 1.035 51%, 1.012 60%, 1 72%)' };
const quietPlayed = { ...played, color: 'currentColor' };
const quietDimmed = { ...dimmed, color: 'currentColor' };

type Code = { title: string; text: string };

const codesFor = ({ pack, name }: Picked, state: MarkState, size: number): Code[] => {
  const options = `{\n  name: "${name}",\n  state: "${state}",\n  size: ${size},\n}`;
  return [
    { title: 'React', text: `import { ${pack.tag} } from "${NAME}/${pack.id}";\n\n<${pack.tag} name="${name}" state="${state}" size={${size}} interactive />` },
    { title: 'useChat', text: `import { useChat } from "@ai-sdk/react";\nimport { ${pack.tag}, fromChatStatus } from "${NAME}/${pack.id}";\n\nconst { status } = useChat();\n\n<${pack.tag} name="${name}" state={fromChatStatus(status)} size={${size}} />` },
    { title: 'JS', text: `import { createMark } from "${NAME}/vanilla";\n\ncreateMark(document.body, ${options});` },
    { title: 'HTML', text: `<script type="module">\nimport { createMark } from "https://esm.sh/${NAME}/vanilla";\n\ncreateMark(document.body, ${options});\n</script>` },
  ];
};

/** Tabs with one pill that slides to the chosen one. */
function Tabs({ codes, tab, onChange }: { codes: Code[]; tab: number; onChange: (tab: number) => void }) {
  const list = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<CSSProperties>({});
  useLayoutEffect(() => {
    const chosen = list.current?.children[tab + 1] as HTMLElement | undefined;
    if (!chosen) return;
    // It has no size until the window is open, and another one when the font arrives
    const watcher = new ResizeObserver(() => setPill({ width: chosen.offsetWidth, translate: `${chosen.offsetLeft}px 0` }));
    watcher.observe(chosen);
    return () => watcher.disconnect();
  }, [tab]);
  function type(event: KeyboardEvent) {
    const next = { ArrowRight: tab + 1, ArrowLeft: tab - 1, Home: 0, End: codes.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    const to = (next + codes.length) % codes.length;
    onChange(to);
    (list.current?.children[to + 1] as HTMLElement).focus();
  }
  return (
    <div className="tabs" ref={list} role="tablist" aria-label="Code for" onKeyDown={type}>
      <span className="pill" style={pill} aria-hidden="true" />
      {codes.map(({ title }, i) => (
        <button key={title} type="button" role="tab" id={`tab-${title}`} aria-controls={`code-${title}`} aria-selected={i === tab} tabIndex={i === tab ? 0 : -1} onClick={() => { onChange(i); playSound('tick', { force: 0.4 }); }}>{title}</button>
      ))}
    </div>
  );
}

const Arrow = ({ isBack = false }: { isBack?: boolean }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={isBack ? { rotate: '180deg' } : undefined}><path d="M4.5 12h15M13.500 6l6 6-6 6" /></svg>
);

type Props = {
  picked: Picked;
  /** What it does when the window opens */
  start: MarkState;
  /** The drawing somebody pressed. The big one grows out of it */
  from: Element | null;
  onPick: (picked: Picked) => void;
  onClose: () => void;
};

/** Everything about one character: watch it, change it, take it with you. */
export function Window({ picked, start, from, onPick, onClose }: Props) {
  const { pack, name } = picked;
  const [state, setState] = useState(start);
  const [size, setSize] = useState<number>(48);
  const [tab, setTab] = useState(0);
  const [isDark, setIsDark] = useState(() => document.documentElement.dataset.theme !== 'light');
  const [isShowing, setIsShowing] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const { play, stop } = useSteps();
  const dialog = useRef<HTMLDialogElement>(null);
  const big = useRef<HTMLDivElement>(null);
  const shown = useRef(name);
  const isOutside = useRef(false);
  const title = capital(name);
  const index = pack.names.indexOf(name);
  const codes = codesFor(picked, state, size);

  // It opens, and the character flies over from its place on the page
  useLayoutEffect(() => {
    const window = dialog.current!;
    if (!window.open) window.showModal();
    window.focus();
    if (wantsLessMotion()) return;
    const to = big.current!.getBoundingClientRect();
    const place = from?.getBoundingClientRect();
    // In a window that scrolls, it would be cut off on its way
    const canFly = place && getComputedStyle(window).overflowY === 'visible';
    const start = canFly
      ? `translate(${place.x + place.width / 2 - to.x - to.width / 2}px, ${place.y + place.height / 2 - to.y - to.height / 2}px) scale(${place.width / to.width})`
      : 'translateY(24px) scale(0.7)';
    big.current!.animate([{ transform: start, ...(canFly ? {} : { opacity: 0 }) }, { transform: 'none', opacity: 1 }], FLY);
  }, [from]);

  // The next one comes in from its own side
  useLayoutEffect(() => {
    if (shown.current === name) return;
    const side = Math.sign(around(index - pack.names.indexOf(shown.current), pack.names.length)) || 1;
    shown.current = name;
    if (!wantsLessMotion()) big.current!.animate([{ transform: `translateX(${side * 56}px) rotate(${side * 10}deg) scale(0.72)`, opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: 'none', opacity: 1 }], FLY);
  }, [index, name, pack]);

  const move = (by: number) => {
    onPick({ pack, name: pack.names[(index + by + pack.names.length) % pack.names.length] });
    playSound('tick', { force: 0.5 });
  };
  const pickState = (next: MarkState) => { note('State', { is: next, on: 'window' }); stop(); setIsShowing(false); setState(next); };
  const showAll = (isOn: boolean) => {
    setIsShowing(isOn);
    if (!isOn) { stop(); return; }
    const others = STATES.filter((one) => one !== 'idle');
    play([...others.map((one, i) => [i * SHOW_TIME, () => setState(one)] as const), [others.length * SHOW_TIME, () => { setState('idle'); setIsShowing(false); }]]);
  };

  function type(event: KeyboardEvent) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  }

  return (
    <dialog ref={dialog} className="window" tabIndex={-1} aria-label={title} onClose={onClose} onKeyDown={type}
      // Only a press that starts and ends outside closes it, so selecting code never does
      onPointerDown={(event) => { isOutside.current = event.target === dialog.current; }}
      onClick={(event: MouseEvent) => { if (isOutside.current && event.target === dialog.current) dialog.current?.close(); }}>
      <button type="button" className="icon close" aria-label="Close" onClick={() => dialog.current?.close()}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      <div className="stage" data-theme={isDark ? 'dark' : 'light'} style={{ '--tint': pack.colorOf(name) } as CSSProperties}>
        <Flourish of={quietDimmed} className="icon" size={22} label="Dark background" aria-pressed={isDark} isOn={isDark} onChange={setIsDark} />
        <div className="big" ref={big}><pack.Mark className="mark" name={name} state={state} size="100%" interactive label={`${title} is ${state}`} /></div>
        <div className="chips" role="group" aria-label={`What ${title} is doing`}>
          {STATES.map((one) => <button key={one} type="button" aria-pressed={one === state} onClick={() => pickState(one)}>{capital(one)}</button>)}
          <Flourish of={quietPlayed} className="all" size={18} isOn={isShowing} aria-pressed={isShowing} onChange={showAll}>Play all</Flourish>
        </div>
        <div className="cast">
          <button type="button" className="icon" aria-label="Previous character" onClick={() => move(-1)}><Arrow isBack /></button>
          <Strip pack={pack} name={name} onPick={onPick} />
          <button type="button" className="icon" aria-label="Next character" onClick={() => move(1)}><Arrow /></button>
        </div>
        <div className="sizes" role="group" aria-label="Size in the code">
          {SIZES.map((one) => (
            <button key={one} type="button" aria-label={`${one} pixels`} aria-pressed={one === size} onClick={() => setSize(one)}><pack.Mark name={name} state={state} size={one} label="" /><span className="name">{one}</span></button>
          ))}
        </div>
      </div>
      <div className="sheet">
        <p className="where">{pack.title}</p>
        <h2 aria-live="polite">{title}</h2>
        <div className="swatch" style={{ '--tint': pack.colorOf(name) } as CSSProperties}><Copy className="hex" what={`Color of ${name}`} text={pack.colorOf(name)}>{pack.colorOf(name)}</Copy></div>
        <Tabs codes={codes} tab={tab} onChange={setTab} />
        <div className="codes">
          {codes.map(({ title: kind, text }, i) => <pre key={kind} id={`code-${kind}`} role="tabpanel" aria-labelledby={`tab-${kind}`} data-hidden={i !== tab}><code>{colored(text)}</code></pre>)}
        </div>
        <Copy text={codes[tab].text} what={`${codes[tab].title} code of ${name}`}>Copy code</Copy>
        <div className="still" role="group" aria-label="Still picture">
          <Copy className="small" what={`SVG of ${name}`} text={drawingOf(name, state)}>Copy SVG</Copy>
          <Flourish of={downloaded} className="small" size={20} label={`Download ${title} as an SVG`} onClick={() => { saveOne(name, state); note('Download', { what: `SVG of ${name}`, state }); }}>SVG</Flourish>
          <Flourish of={downloaded} className="small" size={20} label={`Download ${title} as a PNG`} onClick={() => { note('Download', { what: `PNG of ${name}`, state }); savePng(name, state).then(() => setHasFailed(false), () => setHasFailed(true)); }}>PNG</Flourish>
          {hasFailed && <p role="alert">This browser can't make a PNG. The SVG works.</p>}
        </div>
      </div>
    </dialog>
  );
}
