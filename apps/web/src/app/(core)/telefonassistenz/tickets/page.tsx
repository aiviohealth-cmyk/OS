"use client";

import { useState, useMemo, useCallback } from "react";
import { TicketList } from "@/components/tickets/TicketList";
import { TicketDetailDrawer } from "@/components/tickets/TicketDetailDrawer";
import { AssignTicketDialog } from "@/components/tickets/AssignTicketDialog";
import { CreateTicketDialog } from "@/components/tickets/CreateTicketDialog";
import { CloseTicketDialog } from "@/components/tickets/CloseTicketDialog";
import { PersonRolePicker } from "@/components/tickets/PersonRolePicker";
import { TicketSubNav } from "@/components/tickets/TicketSubNav";
import {
  MOCK_TICKETS,
  MOCK_TICKET_FILTERS,
  MOCK_TICKET_HISTORIES,
  MOCK_STAFF,
} from "@/lib/api/tickets.mock";
import {
  showAssignToast,
  showCreateToast,
  showCloseToast,
} from "@/components/tickets/ticket-toasts";

export default function TicketsPage() {
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const filteredTickets = useMemo(() => {
    let tickets = MOCK_TICKETS;
    if (activeFilter === "ki_mira") {
      tickets = tickets.filter((t) => t.assignee.type === "ki_mira" && t.status !== "erledigt");
    } else if (activeFilter === "staff") {
      tickets = tickets.filter((t) => t.assignee.type === "staff" && t.status !== "erledigt");
    } else if (activeFilter === "done") {
      tickets = tickets.filter((t) => t.status === "erledigt");
    } else {
      tickets = tickets.filter((t) => t.status !== "erledigt");
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      tickets = tickets.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.caller.toLowerCase().includes(q) ||
          t.number.toLowerCase().includes(q)
      );
    }
    return tickets;
  }, [activeFilter, searchQuery]);

  const activeTicket = useMemo(
    () => MOCK_TICKETS.find((t) => t.id === activeTicketId) ?? null,
    [activeTicketId]
  );

  const activeTicketHistory = useMemo(
    () => (activeTicketId ? (MOCK_TICKET_HISTORIES[activeTicketId] ?? []) : []),
    [activeTicketId]
  );

  const handleAssign = useCallback(
    (assigneeId: string, _note?: string) => {
      const person = MOCK_STAFF.find((s) => s.id === assigneeId);
      const ticket = MOCK_TICKETS.find((t) => t.id === activeTicketId);
      setAssignOpen(false);
      if (ticket && person) {
        showAssignToast(ticket.number, person.name);
      }
    },
    [activeTicketId]
  );

  const handleCreate = useCallback((_data: { title: string; task: string }) => {
    setCreateOpen(false);
    showCreateToast("Ticket angelegt. Mira ruft die Apotheke am Ring heute bis 17:00 Uhr an.");
  }, []);

  const handleClose = useCallback(
    (_data: { finalNote: string }) => {
      const ticket = MOCK_TICKETS.find((t) => t.id === activeTicketId);
      setCloseOpen(false);
      if (ticket) {
        showCloseToast(ticket.number, () => handleRevertClose(ticket.id));
      }
    },
    [activeTicketId]
  );

  const handleRevertClose = useCallback((_ticketId: string) => {}, []);

  const handlePersonSelect = useCallback((_personId: string) => {
    setPickerOpen(false);
  }, []);

  const currentUser = MOCK_STAFF.find((s) => s.isCurrentUser);

  return (
    <div className="bg-[#F9FAFB] min-h-full max-md:pb-[100px] md:pb-[120px] lg:pb-0">
      <div className="max-w-[1184px] mx-auto px-8 max-md:px-4 md:px-6 lg:px-8 pt-7 max-md:pt-5">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-[24px] font-semibold text-[#0A0A0F] tracking-[-0.01em]">Tickets</h1>
        </div>

        <TicketSubNav active="tickets" />

        <div className="mt-4">
          <TicketList
            tickets={filteredTickets}
            filters={MOCK_TICKET_FILTERS}
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            activeTicketId={activeTicketId}
            onTicketSelect={setActiveTicketId}
            onCreateTicket={() => setCreateOpen(true)}
          />
        </div>

        {activeTicket && (
          <TicketDetailDrawer
            open={!!activeTicketId}
            ticket={activeTicket}
            history={activeTicketHistory}
            onClose={() => setActiveTicketId(null)}
            onAssign={() => setAssignOpen(true)}
            onCloseTicket={() => setCloseOpen(true)}
          />
        )}

        {activeTicket && (
          <AssignTicketDialog
            open={assignOpen}
            ticket={activeTicket}
            staff={MOCK_STAFF}
            currentUser={currentUser}
            onClose={() => setAssignOpen(false)}
            onAssign={handleAssign}
          />
        )}

        <CreateTicketDialog
          open={createOpen}
          staff={MOCK_STAFF}
          onClose={() => setCreateOpen(false)}
          onCreate={handleCreate}
        />

        {activeTicket && (
          <CloseTicketDialog
            open={closeOpen}
            ticket={activeTicket}
            onClose={() => setCloseOpen(false)}
            onConfirmClose={handleClose}
            onRevert={handleRevertClose}
          />
        )}

        <PersonRolePicker
          open={pickerOpen}
          staff={MOCK_STAFF}
          onSelect={handlePersonSelect}
          onClose={() => setPickerOpen(false)}
        />
      </div>
    </div>
  );
}
