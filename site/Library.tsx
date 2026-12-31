import { STATES } from 'nodkin/ghosts';
import type { MarkState } from 'nodkin/ghosts';
import { Flourish, downloaded, playSound } from 'flourishes';
import { useCallback, useState } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import { savePack } from './files.ts';
import { useLate } from './hooks.ts';
import { capital } from './name.ts';
import { COUNT, PACKS, find } from './packs.ts';
import type { Picked, SitePack } from './packs.ts';
import { Link } from './router.tsx';
import { note } from './track.ts';
import { Window } from './Window.tsx';

const WAVE = 45; // ms from one column or row to the next
const COLUMNS = 4;

function Character({ pack, name, state, index }: { pack: SitePack; name: string; state: MarkState; index: number }) {
  const late = useLate(state, ((index % COLUMNS) + Math.floor(index / COLUMNS)) * WAVE);
  return <pack.Mark className="mark" name={name} state={late} size="100%" interactive label="" />;
}

/** An address like /library#hazel opens the window of Hazel. */
const inAddress = () => find(location.hash.slice(1));
const setAddress = (name: string) => history.replaceState(null, '', name ? `#${name}` : location.pathname);

export function Library() {
  const [picked, setPicked] = useState<Picked>(() => inAddress() ?? { pack: PACKS[0], name: PACKS[0].names[0] });
  const [opened, setOpened] = useState(() => {
    const asked = inAddress();
    return { turn: asked ? 1 : 0, from: null as Element | null, away: '' };
  });
  const [state, setState] = useState<MarkState>('idle');

  const pick = useCallback((next: Picked) => { setPicked(next); setAddress(next.name); note('See character', { name: next.name, pack: next.pack.id }); }, []);
  const close = useCallback(() => { setOpened((now) => ({ ...now, away: '' })); setAddress(''); playSound('close', { force: 0.4 }); }, []);
  const open = (next: Picked, event: MouseEvent) => {
    const from = event.currentTarget.querySelector('.mark');
    pick(next);
    setOpened(({ turn }) => ({ turn: turn + 1, from, away: next.name }));
  };

  return (
    <div className="page library">
      <div className="intro">
        <h1>Library</h1>
        <p className="facts"><span>{COUNT} characters</span><span>{STATES.length} states</span></p>
        <p>Pick what your AI is doing and watch them act it out. Press one to take it with you, or read the <Link className="link" href="/docs">docs</Link>.</p>
      </div>
      <div className="rail" role="group" aria-labelledby="doing">
        <p id="doing">What they are doing</p>
        {STATES.map((value) => (
          <button key={value} type="button" aria-pressed={value === state} onClick={() => { setState(value); playSound('tick', { force: 0.4 }); note('State', { is: value, on: 'library' }); }}>
            {/* Only on a phone, where the rail is a bar at the bottom */}
            <span className="face" aria-hidden="true"><picked.pack.Mark name={picked.name} state={value} size={34} label="" /></span>
            <span className="what">{capital(value)}</span>
          </button>
        ))}
      </div>
      <div className="parts">
        {PACKS.map((pack) => (
          <section key={pack.id} id={pack.id} aria-labelledby={`${pack.id}-title`}>
            <div className="title">
              <h2 id={`${pack.id}-title`}>{pack.title}</h2>
              <Flourish of={downloaded} className="small" size={20} label={`Download all ${pack.title}`} onClick={() => { savePack(pack); note('Download', { what: `All ${pack.title}` }); }}>Download all</Flourish>
            </div>
            <ul className="grid">
              {pack.names.map((name, i) => (
                <li key={name} style={{ '--late': `${i * 30}ms` } as CSSProperties}>
                  <button type="button" aria-haspopup="dialog" data-picked={opened.turn > 0 && name === picked.name} data-away={name === opened.away} onClick={(event) => open({ pack, name }, event)}>
                    <Character pack={pack} name={name} state={state} index={i} />
                    <span className="name">{capital(name)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {opened.turn > 0 && <Window key={opened.turn} picked={picked} start={state} from={opened.from} onPick={pick} onClose={close} />}
    </div>
  );
}
