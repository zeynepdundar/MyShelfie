"use client";

import { useEffect } from "react";

interface UndoToastProps {
  message: string;
  undoLabel: string;
  onUndo: () => void;
  /** Süre dolunca ya da geri alınınca çağrılır; bildirimi kapatır. */
  onDismiss: () => void;
  /** Bildirim kaç ms açık kalır. */
  duration?: number;
}

/**
 * Altta ortalanmış "… · Geri al" bildirimi. Bir işlem hemen uygulanır;
 * kullanıcı birkaç saniye içinde geri alabilir (alıntı silme, okundu işaretleme).
 */
export function UndoToast({ message, undoLabel, onUndo, onDismiss, duration = 6000 }: UndoToastProps) {
  useEffect(() => {
    const timeout = window.setTimeout(onDismiss, duration);
    return () => window.clearTimeout(timeout);
  }, [message, onDismiss, duration]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-4 rounded-full border border-[var(--sf-edge)] bg-[var(--sf-ivory)] py-2.5 pl-5 pr-2.5 text-sm shadow-panel"
    >
      <span className="truncate">{message}</span>
      <button
        type="button"
        onClick={() => {
          onDismiss();
          onUndo();
        }}
        className="shrink-0 rounded-full px-3 py-1 font-semibold text-accent-ink transition-colors hover:bg-[rgba(90,33,52,0.08)]"
      >
        {undoLabel}
      </button>
    </div>
  );
}
