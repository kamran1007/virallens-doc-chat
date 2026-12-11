"use client";

import { useCallback, useSyncExternalStore } from "react";

const STORAGE_EVENT = "doclens-conversation-changed";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getServerSnapshot(): undefined {
  return undefined;
}

export function useActiveConversation(userId?: string) {
  const storageKey = userId ? `doclens_active_conversation_${userId}` : null;

  const getSnapshot = useCallback(() => {
    return storageKey ? window.localStorage.getItem(storageKey) : null;
  }, [storageKey]);

  const storedConversationId = useSyncExternalStore<string | null | undefined>(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const setActiveConversationId = useCallback((id: string | null) => {
    if (!storageKey) return;
    if (id) window.localStorage.setItem(storageKey, id);
    else window.localStorage.removeItem(storageKey);
    window.dispatchEvent(new Event(STORAGE_EVENT));
  }, [storageKey]);

  const clearIfCurrent = useCallback((id: string) => {
    if (storageKey && window.localStorage.getItem(storageKey) === id) {
      setActiveConversationId(null);
    }
  }, [storageKey, setActiveConversationId]);

  return {
    activeConversationId: storedConversationId ?? null,
    isConversationRestored: Boolean(userId) && storedConversationId !== undefined,
    setActiveConversationId,
    clearIfCurrent,
  };
}