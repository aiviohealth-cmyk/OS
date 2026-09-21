import React from "react"
import { cn } from "@/lib/utils"

type WissenStatus = "aktiv" | "deaktiviert" | "abgelaufen" | "offen" | "beantwortet"

interface WissenStatusPillProps {
  status: WissenStatus
  className?: string
}

const pillStyles: Record<WissenStatus, { bg: string; text: string }> = {
  aktiv: { bg: "#D1FAE5", text: "#065F46" },
  deaktiviert: { bg: "#F3F4F6", text: "#374151" },
  abgelaufen: { bg: "#FEF3C7", text: "#92400E" },
  offen: { bg: "#FEF3C7", text: "#92400E" },
  beantwortet: { bg: "#D1FAE5", text: "#065F46" },
}

const labels: Record<WissenStatus, string> = {
  aktiv: "Aktiv",
  deaktiviert: "Deaktiviert",
  abgelaufen: "Abgelaufen",
  offen: "Offen",
  beantwortet: "Beantwortet",
}

export function WissenStatusPill({ status, className }: WissenStatusPillProps) {
  const s = pillStyles[status]
  return (
    <span
      className={cn("inline-flex items-center h-[24px] px-[8px] rounded-[4px] text-[12px] font-semibold", className)}
      style={{ background: s.bg, color: s.text }}
    >
      {labels[status]}
    </span>
  )
}
