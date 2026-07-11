"use client";

/**
 * Shared backdrop overlay for all popups, dialogs, and modals.
 *
 * Implements the global blur-backdrop standard (GRAAAAAA-11585).
 * Uses Tailwind CSS utilities — relies on the native `backdrop-blur-sm` class.
 *
 * Usage:
 *   <div className="fixed inset-0 z-50 flex items-center justify-center">
 *     <BackdropOverlay onClick={onClose} />
 *     <dialog open className="relative z-50 ...">...</dialog>
 *   </div>
 *
 * Or as a sibling backdrop:
 *   <BackdropOverlay onClick={handleClose} />
 */

interface BackdropOverlayProps {
  /**
   * Called when the backdrop is clicked (to close the popup).
   * Set to `undefined` to disable close-on-backdrop behavior.
   */
  onClick?: () => void;
  /**
   * Backdrop opacity. Default: `bg-black/50` (50% black, matches Modal standard).
   * Alternatives: `bg-black/40` for lighter overlay situations.
   */
  className?: string;
}

export function BackdropOverlay({ onClick, className }: BackdropOverlayProps) {
  return (
    <div
      className={`fixed inset-0 backdrop-blur-sm transition-opacity ${className ?? "bg-black/50"}`}
      onClick={onClick}
      onKeyDown={(e) => e.key === "Escape" && onClick?.()}
      role="presentation"
      aria-hidden="true"
    />
  );
}

BackdropOverlay.displayName = "BackdropOverlay";
