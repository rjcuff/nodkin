import { useId } from 'react';
import type { ComponentType } from 'react';
import type { MarkProps } from './createMark.tsx';
import { SIZE, readState, rootOf, sizeOf, sizeStyleOf } from './options.ts';
import { renderInside } from './still.ts';
import type { Pack } from './types.ts';

/** In a server component a character is a still picture without JavaScript, unless it is interactive. */
export function createServerMark<Extra extends object = object>(pick: (props: Extra) => Pack, Live: ComponentType<MarkProps & Extra>) {
  return function Mark(props: MarkProps & Extra) {
    const id = `mark${useId().replace(/[^a-zA-Z0-9]/g, '')}-`;
    if (props.interactive) return <Live {...props} />;
    const { name: _, interactive: __, state: wanted, size = SIZE, label, style, ...rest } = props as MarkProps & { name?: string };
    const pack = pick(props);
    const state = readState(wanted);
    return <svg {...rootOf(state, label)} {...rest} {...sizeOf(size)} style={{ ...sizeStyleOf(size), ...style }} dangerouslySetInnerHTML={{ __html: renderInside(pack, state, id) }} />;
  };
}
