# Nodkin

Tiny animated characters that show what your AI is up to.

<a href="https://nodkin.dev">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/rjcuff/nodkin/main/site/public/share.png">
    <img src="https://raw.githubusercontent.com/rjcuff/nodkin/main/site/public/nodkin.webp" alt="Ghosts and marbles with faces listen, think, search, work, cheer and get dizzy, one state after the other." width="960">
  </picture>
</a>

**[Meet them all](https://nodkin.dev/library)** · [Docs](https://nodkin.dev/docs)

```sh
npm install nodkin
```

```jsx
import { Ghost } from 'nodkin/ghosts';

<Ghost name="boo" state={isLoading ? 'thinking' : 'idle'} size={56} />
```

Change `state`, and they move there by themselves. They never jump.

## What is in it

- **12 cats**: toast, miso, mochi, tux, latte, earl, taffy, luna, patch, pickle, crouton and cosmo
- **12 clouds**: puff, sunny, grumble, dusky, frosty, floss, drizzle, sundae, cinder, sprout, baa and ace
- **12 ghosts**: boo, hazel, wisp, nod, imp, ogle, posy, echo, mew, baron, gulp and linen
- **12 marbles**, made of color: sol, dusk, lagoon, peach, aurora, ultra, ember, lime, berry, nova, pearl and melon
- **7 states**: idle, listening, thinking, searching, working, done and error. Every pack acts them out in its own way

It is all SVG, so they are sharp at every size. For React 18 and newer, or plain JavaScript. Types are included, and it brings no other packages along.

## Props

| Prop | Default | What it does |
| --- | --- | --- |
| `name` | `"toast"`, `"boo"`, `"sol"` | Who you want |
| `state` | `"idle"` | What your AI is doing |
| `size` | `24` | Pixels, or any CSS length |
| `interactive` | `false` | The eyes follow the pointer, and a press squashes it |
| `label` | the state | What a screen reader says. Use `""` next to text that says the same |

Everything else goes to the `<svg>`.

## With the Vercel AI SDK

```jsx
import { useChat } from '@ai-sdk/react';
import { Marble, fromChatStatus } from 'nodkin/marbles';

const { status } = useChat();

<Marble name="lagoon" state={fromChatStatus(status)} />
```

## Without React

```js
import { createMark } from 'nodkin/vanilla';

const boo = createMark(document.body, { name: 'boo', size: 56 });
boo.set({ state: 'thinking' });
```

`toSvg({ name: 'boo' })` gives you a still one as text, for a file.

## Good to know

- In React, every pack has its own import, so you only load the one you use.
- Pale characters get a thin edge on light pages. They follow the CSS `color-scheme` of your page, so set it to `dark` if your page is dark.
- In a server component, a character is a still picture. With `interactive`, or in a client component, it moves.
- They rest while nobody can see them.
- People who ask their device for less motion get a still picture for every state.

## Contributing

Draw a character, report a problem or change the code: [CONTRIBUTING.md](https://github.com/rjcuff/nodkin/blob/main/CONTRIBUTING.md) says how.

## License

MIT, also for paid work.
