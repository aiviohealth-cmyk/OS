import { showTelephoneToast } from "@/components/telefonassistenz/TelephoneToast";

export function showAssignToast(ticketNumber: string, personName: string) {
  showTelephoneToast({
    message: `Ticket ${ticketNumber} an ${personName} zugewiesen. ${personName} wurde per WhatsApp benachrichtigt.`,
    type: "folgeschritt",
    action: { label: "Öffnen", onClick: () => {} },
  });
}

export function showCreateToast(message: string) {
  showTelephoneToast({
    message,
    type: "folgeschritt",
    action: { label: "Öffnen", onClick: () => {} },
  });
}

export function showCloseToast(ticketNumber: string, onRevert: () => void) {
  showTelephoneToast({
    message: `Ticket ${ticketNumber} abgeschlossen · Rückgängig`,
    type: "mechanical",
    action: { label: "Rückgängig", onClick: onRevert },
  });
}
