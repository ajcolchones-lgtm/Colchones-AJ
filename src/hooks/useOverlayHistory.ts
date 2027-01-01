import { useCallback, useEffect, useRef } from 'react';

interface OverlayHistoryState {
  ajOverlayStack?: string[];
  [key: string]: unknown;
}

function getOverlayStack(): string[] {
  const state = window.history.state as OverlayHistoryState | null;
  return Array.isArray(state?.ajOverlayStack) ? state.ajOverlayStack : [];
}

function getBaseState(): OverlayHistoryState {
  return window.history.state && typeof window.history.state === 'object'
    ? (window.history.state as OverlayHistoryState)
    : {};
}

/**
 * Integrates modals, drawers, and the fullscreen lightbox with browser history.
 * Pressing Back closes ONLY the topmost overlay and returns to the previous view
 * (e.g. Lightbox -> ProductModal -> Storefront) instead of navigating away to #/admin.
 */
export function useOverlayHistory(prefix: string, onClose: () => void) {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const idRef = useRef<string | null>(null);
  const closedByPopRef = useRef(false);

  useEffect(() => {
    if (!idRef.current) {
      idRef.current = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    }
    const id = idRef.current;
    closedByPopRef.current = false;

    const currentStack = getOverlayStack();
    if (!currentStack.includes(id)) {
      window.history.pushState(
        { ...getBaseState(), ajOverlayStack: [...currentStack, id] },
        '',
        window.location.href
      );
    }

    const handlePopState = () => {
      if (!getOverlayStack().includes(id)) {
        closedByPopRef.current = true;
        onCloseRef.current();
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [prefix]);

  /**
   * Close via UI control (X, backdrop, Escape). Pops this overlay's history entry
   * when it is on top of the stack so history stays clean.
   */
  const requestClose = useCallback(() => {
    const id = idRef.current;
    const stack = getOverlayStack();
    if (id && !closedByPopRef.current && stack[stack.length - 1] === id) {
      window.history.back();
      return;
    }
    onCloseRef.current();
  }, []);

  /**
   * Close when immediately transitioning to another overlay (avoids async history.back() race).
   */
  const closeWithoutBack = useCallback(() => {
    const id = idRef.current;
    const stack = getOverlayStack();
    if (id && stack.includes(id)) {
      window.history.replaceState(
        { ...getBaseState(), ajOverlayStack: stack.filter((item) => item !== id) },
        '',
        window.location.href
      );
    }
    closedByPopRef.current = true;
    onCloseRef.current();
  }, []);

  return { requestClose, closeWithoutBack };
}
