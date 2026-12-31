'use client';

import { createMark } from '../createMark.tsx';
import type { MarkProps } from '../createMark.tsx';
import { pickCat } from '../cats/cast.ts';
import type { CatName } from '../cats/cast.ts';

// Next.js doesn't allow `export *` in a client file
export { STATES, fromChatStatus } from '../shared.ts';
export type { ChatStatus, MarkOptions, MarkState } from '../shared.ts';
export { CATS } from '../cats/cast.ts';
export type { CatName } from '../cats/cast.ts';
export type CatProps = MarkProps & { name?: CatName };
export const Cat = createMark<{ name?: CatName }>(({ name }) => pickCat(name));
