import type { MarkState } from './types.ts';

/** The `status` of `useChat()` in the Vercel AI SDK. */
export type ChatStatus = 'submitted' | 'streaming' | 'ready' | 'error';

const STATE_OF: Record<ChatStatus, MarkState> = { submitted: 'thinking', streaming: 'working', ready: 'idle', error: 'error' };

export const fromChatStatus = (status: ChatStatus): MarkState => STATE_OF[status] ?? 'idle';
