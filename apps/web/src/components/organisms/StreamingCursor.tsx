"use client";

interface StreamingCursorProps {
  active?: boolean;
}

export function StreamingCursor({ active = true }: StreamingCursorProps) {
  if (!active) return null;
  return <span className="stream-cursor" aria-hidden="true" />;
}
