import { STATES } from 'boolings/ghosts';
import type { MarkState } from 'boolings/ghosts';
import { Flourish, downloaded } from 'flourishes';
import { useState } from 'react';
import type { CSSProperties } from 'react';
import { CopyIcon, colored } from './Code.tsx';
import { saveOne, savePack } from './files.ts';
import { useLate, useRail } from './hooks.ts';
import { capital } from './name.ts';
import { COUNT, PACKS } from './packs.ts';
import type { SitePack } from './packs.ts';
import { Link } from './router.tsx';

const WAVE = 45; // ms from one column or row to the next
const COLUMNS = 4;

function Character({ pack, name, state, index }: { pack: SitePack; name: string; state: MarkState; index: number }) {
  const late = useLate(state, ((index % COLUMNS) + Math.floor(index / COLUMNS)) * WAVE);
  return <pack.Mark className="mark" name={name} state={late} size="100%" interactive label="" />;
}

export function Library() {
  const [picked, setPicked] = useState({ pack: PACKS[0], name: PACKS[0].names[0] });
  const [state, setState] = useState<MarkState>('idle');
  const rail = useRail(state);
  const code = [`<${picked.pack.tag} name="${picked.name}"`, `state="${state}" />`];
  return (
    <div className="page">
      <div className="intro">
        <h1>Library</h1>
        <p className="facts"><span>{COUNT} characters</span><span>{STATES.length} states</span><span>animated and still</span></p>
        <p>Pick what your AI is doing and watch them act it out. Press one to get its code, or read the <Link className="link" href="/docs">docs</Link>.</p>
      </div>
      <div className="rail" ref={rail} role="group" aria-labelledby="doing">
        <p id="doing">What they are doing</p>
        {STATES.map((value) => <button key={value} type="button" aria-pressed={value === state} onClick={() => setState(value)}>{capital(value)}</button>)}
      </div>
      <div className="parts">
        {PACKS.map((pack) => (
          <section key={pack.id} id={pack.id} aria-labelledby={`${pack.id}-title`}>
            <div className="title">
              <h2 id={`${pack.id}-title`}>{pack.title}</h2>
              <Flourish of={downloaded} className="small" size={20} label={`Download all ${pack.title}`} onClick={() => savePack(pack)}>Download all</Flourish>
            </div>
            <ul className="grid">
              {pack.names.map((name, i) => (
                <li key={name} style={{ '--late': `${i * 30}ms` } as CSSProperties}>
                  <button type="button" aria-pressed={pack === picked.pack && name === picked.name} onClick={() => setPicked({ pack, name })}>
                    <Character pack={pack} name={name} state={state} index={i} />
                    <span className="name">{capital(name)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="dock" role="group" aria-label={`Code for ${capital(picked.name)}`}>
        <code>{code.map((part) => <span key={part}>{colored(part)} </span>)}</code>
        <CopyIcon text={code.join(' ')} label="Copy the code" />
        <Flourish of={downloaded} className="icon" size={22} label={`Download ${capital(picked.name)} as an SVG`} onClick={() => saveOne(picked.name, state)} />
      </div>
    </div>
  );
}
