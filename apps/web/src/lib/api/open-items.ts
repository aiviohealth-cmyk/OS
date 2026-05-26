"use client";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

export interface AgingBucket {
  label: string;
  count: number;
  totalOpenCents: number;
}

export interface OpenItem {
  invoiceId: string;
  invoiceNumber: string;
  totalCents: number;
  paidCents: number;
  openCents: number;
  invoiceDate: string;
  dueDate: string;
  daysOverdue: number;
  status: string;
  patientId?: string;
  patientName?: string;
  matchStatus?: "matched" | "partial" | "unmatched";
}

export interface OpenItemsSummary {
  totalOpenCents: number;
  totalReceivedThisMonthCents: number;
  buckets: AgingBucket[];
  items: OpenItem[];
}

export async function getOpenItems(): Promise<OpenItemsSummary> {
  const res = await fetch(`${BASE}/v1/billing/open-items`, {
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to load open items");
  return res.json();
}
