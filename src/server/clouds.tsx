import { createServerMark } from '../createServerMark.tsx';
import { pickCloud } from '../clouds/cast.ts';
import type { CloudName } from '../clouds/cast.ts';
import { Cloud as Live } from '../react/clouds.tsx';

export * from '../shared.ts';
export { CLOUDS } from '../clouds/cast.ts';
export type { CloudProps } from '../react/clouds.tsx';
export type { CloudName } from '../clouds/cast.ts';
export const Cloud = createServerMark<{ name?: CloudName }>(({ name }) => pickCloud(name), Live);
