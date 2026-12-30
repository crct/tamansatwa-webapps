import type { ChatMessage, ChatSenderRole } from '@tamansatwa/shared';

export interface ChatTypingPayload {
  thread_id: string;
  sender_role: ChatSenderRole;
  sender_name: string;
  is_typing: boolean;
  at: string;
}

export type ChatRealtimeEvent =
  | { type: 'message'; data: ChatMessage }
  | { type: 'typing'; data: ChatTypingPayload };

type ChatListener = (event: ChatRealtimeEvent) => void;

const threadListeners = new Map<string, Set<ChatListener>>();

/**
 * Subscribe a listener to realtime message and typing events for a chat thread.
 */
export function subscribeChatThread(threadId: string, listener: ChatListener): () => void {
  let listeners = threadListeners.get(threadId);
  if (!listeners) {
    listeners = new Set<ChatListener>();
    threadListeners.set(threadId, listeners);
  }
  listeners.add(listener);

  return () => {
    const current = threadListeners.get(threadId);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) {
      threadListeners.delete(threadId);
    }
  };
}

/**
 * Broadcast a realtime event to all active subscribers of a chat thread.
 */
export function publishChatEvent(threadId: string, event: ChatRealtimeEvent): void {
  const listeners = threadListeners.get(threadId);
  if (!listeners || listeners.size === 0) return;

  for (const listener of listeners) {
    try {
      listener(event);
    } catch {
      // Ignore closed/errored stream listeners; onAbort cleans them up.
    }
  }
}
