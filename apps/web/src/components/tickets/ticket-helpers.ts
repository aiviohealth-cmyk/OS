import type { Ticket } from "@/lib/types/tickets";

export function getUrgencyInfo(ticket: Ticket): { color: string } {
  if (ticket.urgency === "notfall") {
    return { color: "text-[#B91C1C]" };
  }
  const hours = getAgeInHours(ticket.createdAt);
  if (hours < 4) {
    return { color: "text-[#B91C1C]" };
  }
  if (hours < 6 || hours >= 24) {
    return { color: "text-[#D97706]" };
  }
  return { color: "text-[#374151]" };
}

function getAgeInHours(dateStr: string): number {
  const diff = Date.now() - new Date(dateStr).getTime();
  return diff / (1000 * 60 * 60);
}

export function getElapsedText(dateStr: string): string {
  const hours = getAgeInHours(dateStr);
  if (hours < 1) {
    const mins = Math.round(hours * 60);
    return `${mins} Min.`;
  }
  if (hours < 24) {
    return `${Math.round(hours)} Std.`;
  }
  const days = Math.round(hours / 24);
  return `${days} Tag${days > 1 ? "e" : ""}`;
}
