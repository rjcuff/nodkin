import { Cat } from 'nodkin/cats';
import { Cloud } from 'nodkin/clouds';
import { Ghost, STATES, fromChatStatus } from 'nodkin/ghosts';
import type { ChatStatus, GhostName, MarkState } from 'nodkin/ghosts';
import { Marble } from 'nodkin/marbles';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Code } from './Code.tsx';
import { Contents } from './Contents.tsx';
import { useSection, useSteps } from './hooks.ts';
import { INSTALL, NAME, capital } from './name.ts';
import { COUNT, PACKS } from './packs.ts';
import { Link } from './router.tsx';
import { StateMenu } from './StateMenu.tsx';
import { note } from './track.ts';

const FROM = `${NAME}/ghosts`;

const CONTENTS = [
  ['Getting started', [['install', 'Installation'], ['usage', 'Usage']]],
  ['Your AI', [['states', 'States'], ['chat', 'With useChat']]],
  ['Make it yours', [['props', 'Props'], ['touch', 'Interactions']]],
  ['Good to know', [['server', 'Server components'], ['plain', 'Without React'], ['access', 'Accessibility'], ['imports', 'Imports']]],
] as const;
const SECTIONS = CONTENTS.flatMap(([, links]) => links.map(([id]) => id));

const WHEN: [state: MarkState, ghost: GhostName, when: string][] = [
  ['idle', 'boo', 'Nothing is happening. It looks around and blinks.'],
  ['listening', 'echo', 'Someone is typing or talking.'],
  ['thinking', 'ogle', 'The message is sent, and there is no answer yet.'],
  ['searching', 'baron', 'It is looking something up or using a tool.'],
  ['working', 'nod', 'The answer is coming in.'],
  ['done', 'gulp', 'The answer is ready.'],
  ['error', 'posy', 'Something went wrong.'],
];

const PROPS: [name: string, type: string, fallback: string, what: string][] = [
  ['name', 'GhostName', '"boo"', 'Who you want. Every pack has its own names.'],
  ['state', 'MarkState', '"idle"', 'What your AI is doing.'],
  ['size', 'number | string', '24', 'Pixels, or any CSS length like "2em".'],
  ['interactive', 'boolean', 'false', 'The eyes follow the pointer, and a press squashes it.'],
  ['label', 'string', 'the state', 'What a screen reader says. Use "" to say nothing.'],
];

const CHAT: [ms: number, status: ChatStatus][] = [[0, 'submitted'], [2200, 'streaming'], [5200, 'ready']];

function Lineup() {
  const [{ pack, name }, setPicked] = useState({ pack: PACKS[0], name: PACKS[0].names[0] });
  const [state, setState] = useState<MarkState>('thinking');
  return (
    <div className="lineup">
      {PACKS.map((row) => (
        <div key={row.id} className="row" role="group" aria-label={row.title}>
          {row.names.map((one) => (
            <button key={one} type="button" aria-label={capital(one)} aria-pressed={one === name} onClick={() => { setPicked({ pack: row, name: one }); note('See character', { name: one, pack: row.id }); }}>
              <span className="tip" aria-hidden="true">{capital(one)}</span>
              <row.Mark className="mark" name={one} state={one === name ? state : 'idle'} size="100%" interactive label="" />
            </button>
          ))}
        </div>
      ))}
      <StateMenu who={capital(name)} pack={pack} name={name} state={state} onChange={(next) => { setState(next); note('State', { is: next, on: 'docs' }); }} />
      <Code label="Your character">{`import { ${pack.tag} } from "${NAME}/${pack.id}";\n\n<${pack.tag} name="${name}" state="${state}" size={56} interactive />`}</Code>
    </div>
  );
}

function Chat() {
  const [status, setStatus] = useState<ChatStatus>('ready');
  const { play } = useSteps();
  return (
    <div className="demo">
      <Ghost className="mark" name="echo" state={fromChatStatus(status)} size={72} interactive label="" />
      <p role="status"><code>{status}</code></p>
      <button type="button" className="small" onClick={() => { play(CHAT.map(([ms, next]) => [ms, () => setStatus(next)])); note('Try the chat'); }}>Send a message</button>
    </div>
  );
}

const Section = ({ id, title, children }: { id: string; title: string; children: ReactNode }) => <section id={id} aria-labelledby={`${id}-title`}><h2 id={`${id}-title`}>{title}</h2>{children}</section>;

export function Docs() {
  const section = useSection(SECTIONS);
  return (
    <div className="page docs">
      <div className="intro">
        <h1>Docs</h1>
        <p className="facts"><span>{COUNT} characters</span><span>{STATES.length} states</span><span>zero dependencies</span></p>
        <p>Animated SVG characters for React that show what your AI is doing. You set the state, and they move there by themselves. See them all in the <Link className="link" href="/library">library</Link>.</p>
      </div>
      <Contents contents={CONTENTS} section={section} />
      <div className="parts">
        <Lineup />
        <Section id="install" title="Installation">
          <Code label="Install">{INSTALL}</Code>
          <p>Works with React 18 and newer. Every pack has its own import, so you only load the one you use.</p>
        </Section>
        <Section id="usage" title="Usage">
          <p>Change <code>state</code> whenever your AI does something else. They never jump, they move over.</p>
          <Code label="Usage">{`import { Ghost } from "${FROM}";\n\nexport function Reply({ isLoading }) {\n  return <Ghost name="nod" state={isLoading ? "thinking" : "done"} />;\n}`}</Code>
        </Section>
        <Section id="states" title="States">
          <ul className="states">
            {WHEN.map(([state, ghost, when]) => <li key={state}><Ghost className="mark" name={ghost} state={state} size={64} interactive label="" /><div><code>{state}</code><p>{when}</p></div></li>)}
          </ul>
        </Section>
        <Section id="chat" title="With useChat">
          <p><code>fromChatStatus</code> turns the status of the Vercel AI SDK into a state. Use it where you send the messages.</p>
          <Chat />
          <Code label="With useChat">{`"use client";\n\nimport { useChat } from "@ai-sdk/react";\nimport { Ghost, fromChatStatus } from "${FROM}";\n\nexport function Chat() {\n  const { sendMessage, status } = useChat();\n  return (\n    <>\n      <Ghost name="echo" state={fromChatStatus(status)} />\n      <button onClick={() => sendMessage({ text: "Hi" })}>Say hi</button>\n    </>\n  );\n}`}</Code>
        </Section>
        <Section id="props" title="Props">
          <ul className="props">
            {PROPS.map(([name, type, fallback, what]) => <li key={name}><p><code>{name}</code><span>{type}</span><span>default {fallback}</span></p><p>{what}</p></li>)}
          </ul>
          <p>Everything else goes to the <code>svg</code>, like <code>className</code>, <code>style</code> and <code>ref</code>.</p>
        </Section>
        <Section id="touch" title="Interactions">
          <p>With <code>interactive</code>, the eyes follow the pointer. Press a character and it squashes.</p>
          <div className="demo"><Cat className="mark" name="miso" size={112} interactive label="" /><Cloud className="mark" name="sunny" size={112} interactive label="" /><Ghost className="mark" name="imp" size={112} interactive label="" /><Marble className="mark" name="lagoon" size={112} interactive label="" /></div>
          <Code label="Interactions">{'<Cat name="miso" size={112} interactive />\n<Cloud name="sunny" size={112} interactive />\n<Ghost name="imp" size={112} interactive />\n<Marble name="lagoon" size={112} interactive />'}</Code>
        </Section>
        <Section id="server" title="Server components">
          <p>In a server component, a character is a still picture. Add <code>interactive</code>, or use it in a client component, and it moves.</p>
        </Section>
        <Section id="plain" title="Without React">
          <p><code>createMark</code> puts a character in any element. <code>toSvg</code> gives you a still one as text, for a file.</p>
          <Code label="Without React">{`import { createMark } from "${NAME}/vanilla";\n\nconst boo = createMark(document.body, { name: "boo", size: 56 });\n\nboo.set({ state: "thinking" });\nboo.destroy();`}</Code>
        </Section>
        <Section id="access" title="Accessibility">
          <p>A screen reader says the state. Next to text that says the same, give it an empty label.</p>
          <Code label="Accessibility">{'<p><Ghost state="thinking" label="" /> Thinking</p>'}</Code>
          <p>People who ask their device for less motion get a still picture for every state.</p>
        </Section>
        <Section id="imports" title="Imports">
          <Code label="Imports">{`import { Ghost, GHOSTS, STATES, fromChatStatus } from "${FROM}";\nimport type { GhostName, GhostProps, MarkState } from "${FROM}";\n\nimport { Marble, MARBLES } from "${NAME}/marbles";\nimport { Cat, CATS } from "${NAME}/cats";\nimport { Cloud, CLOUDS } from "${NAME}/clouds";`}</Code>
          <p>Every pack works the same way. <code>GHOSTS</code> and <code>STATES</code> are lists of all the names, handy for a picker.</p>
        </Section>
      </div>
    </div>
  );
}
