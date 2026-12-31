import { settle } from './edge.ts';
import { bringToLife } from './engine.ts';
import { SIZE, readState, rootOf } from './options.ts';
import type { MarkOptions } from './options.ts';
import { renderInside } from './still.ts';
import type { Pack } from './types.ts';

// Text from a server can land on a page that makes its own, so every start counts in its own series
const series = Math.random().toString(36).slice(2, 7);
let made = 0;
const nextId = () => `mark${series}${(made += 1)}-`;
const escape = (text: string) => text.replace(/[&<>"]/g, (letter) => `&#${letter.charCodeAt(0)};`);
const lengthOf = (size: number | string) => (typeof size === 'number' ? `${size}px` : size);

export type VanillaMark<Extra extends object = object> = {
  svg: SVGSVGElement;
  /** Changes only what you pass */
  set: (options: MarkOptions & Extra) => void;
  /** The squash of a click */
  poke: () => void;
  destroy: () => void;
};

export function createVanilla<Extra extends object = object>(pick: (options: Extra) => Pack) {
  /** A still mark as text: for a file, or HTML from a server. It has room around it, because a file is cut off at its edges. */
  function toSvg(options: MarkOptions & Extra = {} as MarkOptions & Extra): string {
    const pack = pick(options);
    const state = readState(options.state);
    const size = options.size ?? SIZE;
    const root = { xmlns: 'http://www.w3.org/2000/svg', 'xmlns:xlink': 'http://www.w3.org/1999/xlink', ...rootOf(state, options.label), viewBox: '-9 -9 82 82', width: size, height: size };
    const attributes = Object.entries(root).map(([name, value]) => ` ${name}="${escape(String(value))}"`).join('');
    // Older editors only know xlink:href
    return `<svg${attributes}>${settle(renderInside(pack, state, nextId())).replaceAll(' href="#', ' xlink:href="#')}</svg>`;
  }

  /** Puts a live mark at the end of an element. */
  function createMark(parent: Element, options: MarkOptions & Extra = {} as MarkOptions & Extra): VanillaMark<Extra> {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const id = nextId();
    let now = options;

    const read = () => {
      return { pack: pick(now), state: readState(now.state), interactive: now.interactive ?? false };
    };
    function dress() {
      const root: Record<string, unknown> = rootOf(readState(now.state), now.label);
      for (const name of ['role', 'aria-label', 'aria-hidden']) svg.removeAttribute(name);
      for (const name in root) svg.setAttribute(name, String(root[name]));
      svg.style.width = svg.style.height = lengthOf(now.size ?? SIZE);
    }
    function start() {
      const { pack, ...rest } = read();
      svg.innerHTML = renderInside(pack, rest.state, id, true);
      return bringToLife(svg, pack, rest);
    }

    dress();
    parent.append(svg);
    let live = start();
    let drawing = pick(now).name;

    return {
      svg,
      set(next) {
        now = { ...now, ...next };
        dress();
        if (drawing === pick(now).name) { const { pack: _, ...rest } = read(); live.set(rest); return; }
        live.stop();
        live = start();
        drawing = pick(now).name;
      },
      poke: () => live.poke(),
      destroy() { live.stop(); svg.remove(); },
    };
  }

  return { createMark, toSvg };
}
