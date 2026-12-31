import { createServerMark } from '../createServerMark.tsx';
import { pickCat } from '../cats/cast.ts';
import type { CatName } from '../cats/cast.ts';
import { Cat as Live } from '../react/cats.tsx';

export * from '../shared.ts';
export { CATS } from '../cats/cast.ts';
export type { CatProps } from '../react/cats.tsx';
export type { CatName } from '../cats/cast.ts';
export const Cat = createServerMark<{ name?: CatName }>(({ name }) => pickCat(name), Live);
