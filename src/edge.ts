import type { Attributes } from './types.ts';

/** One color for light pages, another for dark ones. */
export const either = (onLight: string, onDark: string) => `light-dark(${onLight}, ${onDark})`;

/** A line around something pale, so it doesn't melt into a light page. It follows the color-scheme of the page, and a dark one shows nothing. */
export const edge = (color: string, width = 1.8): Attributes => ({ stroke: either(color, 'transparent'), 'stroke-width': width, 'stroke-linejoin': 'round' });

/** Files don't know the page they end up on, and drawing apps don't know light-dark(). They always get the first color. */
export const settle = (svg: string) => svg.replace(/light-dark\(([^,]+), [^)]+\)/g, '$1');
