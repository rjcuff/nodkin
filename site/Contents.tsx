import { expanded, playSound, useFlourish } from 'flourishes';
import type { CSSProperties, KeyboardEvent } from 'react';
import { useMenu } from './hooks.ts';

const chevron = { ...expanded, color: 'currentColor' };

type Props = { contents: readonly (readonly [title: string, links: readonly (readonly [id: string, text: string])[]])[]; section: string };

/** What is on this page. On a phone it is a button at the bottom that opens a list. */
export function Contents({ contents, section }: Props) {
  const [icon, player] = useFlourish(chevron, { size: 20, sound: false });
  const { status, isOpen, open, close, box } = useMenu((isNow) => {
    if (isNow) player.current.play();
    else player.current.turnOff({ isQuiet: true });
    playSound('tap', { force: 0.4 });
  });
  const links = contents.flatMap(([, all]) => all);
  const now = links.find(([id]) => id === section)?.[1];
  const type = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !isOpen) return;
    close();
    box.current?.querySelector('button')?.focus();
  };
  return (
    <div className="contents" ref={box} data-status={status} onKeyDown={type} onBlur={(event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close(); }}>
      <button type="button" className="here" aria-expanded={isOpen} aria-controls="contents" onClick={(event) => {
        event.currentTarget.focus(); // Safari doesn't, and Escape needs it
        if (isOpen) close();
        else open();
      }}>
        <span className="unseen">On this page: </span>
        <span className="now" key={now}>{now}</span>
        {icon}
      </button>
      <nav className="rail" id="contents" aria-label="On this page">
        {contents.map(([title, all], i) => (
          <div key={title} style={{ '--late': `${i * 35}ms` } as CSSProperties}>
            <p>{title}</p>
            {all.map(([id, text]) => <a key={id} href={`#${id}`} aria-current={id === section ? 'true' : undefined} onClick={close}>{text}</a>)}
          </div>
        ))}
      </nav>
    </div>
  );
}
