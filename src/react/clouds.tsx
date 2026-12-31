'use client';

import { createMark } from '../createMark.tsx';
import type { MarkProps } from '../createMark.tsx';
import { pickCloud } from '../clouds/cast.ts';
import type { CloudName } from '../clouds/cast.ts';

// Next.js doesn't allow `export *` in a client file
export { STATES, fromChatStatus } from '../shared.ts';
export type { ChatStatus, MarkOptions, MarkState } from '../shared.ts';
export { CLOUDS } from '../clouds/cast.ts';
export type { CloudName } from '../clouds/cast.ts';
export type CloudProps = MarkProps & { name?: CloudName };
export const Cloud = createMark<{ name?: CloudName }>(({ name }) => pickCloud(name));
