import { copied, useFlourish } from 'flourishes';
import { useCopy } from './hooks.ts';
import { note } from './track.ts';

// Enough for the short examples on this site
const PARTS = /(?<word>\b(?:import|from|export|function|return|const|npm)\b|=>)|(?<quote>"[^"]*"|'[^']*')|(?<tag><\/?(?:[A-Za-z]\w*)?|\/?>)|(?<prop>\b\w+(?==["{])|\binteractive(?= \/>))|(?<number>\b\d+\b)/g;

export function colored(code: string) {
  const parts = [];
  let end = 0;
  for (const match of code.matchAll(PARTS)) {
    const kind = Object.entries(match.groups!).find(([, value]) => value)![0];
    parts.push(code.slice(end, match.index), <span key={match.index} className={kind}>{match[0]}</span>);
    end = match.index + match[0].length;
  }
  return [...parts, code.slice(end)];
}

export function CopyIcon({ text, label = 'Copy' }: { text: string; label?: string }) {
  const { result, copy } = useCopy();
  const [icon, player] = useFlourish(copied, { size: 22 });
  return (
    <button type="button" className="icon" aria-label={label} onClick={async () => { if (await copy(text)) { player.current.play(); note('Copy', { what: label }); } }}>
      {icon}
      <span className="unseen" role="status">{result === 'failed' ? 'Can’t copy' : result && 'Copied'}</span>
    </button>
  );
}

export function Code({ children, label }: { children: string; label: string }) {
  return (
    <div className="code">
      <pre tabIndex={0} role="region" aria-label={label}><code>{colored(children)}</code></pre>
      <CopyIcon text={children} label={`Copy: ${label}`} />
    </div>
  );
}
