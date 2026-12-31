import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState } from 'react';
import type { SVGAttributes } from 'react';
import { bringToLife } from './engine.ts';
import type { Live } from './engine.ts';
import { SIZE, readState, rootOf, sizeOf, sizeStyleOf } from './options.ts';
import type { MarkOptions } from './options.ts';
import { renderInside } from './still.ts';
import type { MarkState, Pack } from './types.ts';

export type MarkProps = MarkOptions & Omit<SVGAttributes<SVGSVGElement>, 'children' | 'dangerouslySetInnerHTML' | 'viewBox' | 'width' | 'height'>;
type LiveProps = Omit<MarkProps, 'state'> & { pack: Pack; state: MarkState };

const LiveMark = forwardRef<SVGSVGElement, LiveProps>(function LiveMark({ pack, state, size = SIZE, interactive = false, label, style, ...rest }, ref) {
  const id = `mark${useId().replace(/[^a-zA-Z0-9]/g, '')}-`;
  // React draws the first picture once. After that only the engine changes it
  const [first] = useState(() => ({ __html: renderInside(pack, state, id, true) }));
  const svg = useRef<SVGSVGElement>(null);
  const live = useRef<Live | null>(null);
  const latest = useRef({ state, interactive });
  latest.current = { state, interactive };
  useImperativeHandle(ref, () => svg.current!);

  useEffect(() => {
    live.current = bringToLife(svg.current!, pack, latest.current);
    return () => live.current?.stop();
  }, [pack]);
  useEffect(() => live.current?.set({ state, interactive }), [state, interactive]);

  return <svg {...rootOf(state, label)} {...rest} ref={svg} {...sizeOf(size)} style={{ ...sizeStyleOf(size), ...style }} dangerouslySetInnerHTML={first} suppressHydrationWarning />;
});

/** Makes the component of a pack, which picks a character by its name. */
export function createMark<Extra extends object = object>(pick: (props: Extra) => Pack) {
  const Mark = forwardRef<SVGSVGElement, MarkProps & Extra>(function Mark(props, ref) {
    const { name: _, state, ...rest } = props as MarkProps & { name?: string };
    const pack = pick(props as unknown as Extra);
    // Another character is another drawing, so it starts again
    return <LiveMark {...rest} key={pack.name} ref={ref} pack={pack} state={readState(state)} />;
  });
  return Mark;
}
