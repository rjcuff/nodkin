'use client';

// Next.js doesn't allow `export *` in a client file
export { GHOSTS, Ghost } from './react/ghosts.tsx';
export type { GhostName, GhostProps } from './react/ghosts.tsx';
export { MARBLES, Marble } from './react/marbles.tsx';
export type { MarbleName, MarbleProps } from './react/marbles.tsx';
export { STATES, fromChatStatus } from './shared.ts';
export type { ChatStatus, MarkOptions, MarkState } from './shared.ts';
