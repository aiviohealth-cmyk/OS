import { apiClient } from "./client";
import type { Ticket, TicketHistoryEntry, StaffMember, TicketFilter } from "../types/tickets";

export const ticketAPI = {
  getTickets: async (filters?: { filterId?: string; search?: string; sort?: string }) => {
    const params = new URLSearchParams();
    if (filters?.filterId) params.append("filterId", filters.filterId);
    if (filters?.search) params.append("search", filters.search);
    if (filters?.sort) params.append("sort", filters.sort);
    const query = params.toString();
    return apiClient.get<Ticket[]>(`/v1/tickets${query ? `?${query}` : ""}`);
  },

  getTicket: async (id: string) => {
    return apiClient.get<Ticket>(`/v1/tickets/${id}`);
  },

  getTicketHistory: async (ticketId: string) => {
    return apiClient.get<TicketHistoryEntry[]>(`/v1/tickets/${ticketId}/history`);
  },

  createTicket: async (data: {
    title: string;
    task: string;
    contactIds?: string[];
    attachments?: File[];
    assigneeId?: string;
  }) => {
    return apiClient.post<Ticket>("/v1/tickets", data);
  },

  assignTicket: async (
    ticketId: string,
    data: {
      assigneeId: string;
      note?: string;
      attachments?: File[];
    }
  ) => {
    return apiClient.post<Ticket>(`/v1/tickets/${ticketId}/assign`, data);
  },

  closeTicket: async (
    ticketId: string,
    data: {
      finalNote: string;
      feedbackRating?: "positive" | "negative";
      feedbackText?: string;
    }
  ) => {
    return apiClient.post<Ticket>(`/v1/tickets/${ticketId}/close`, data);
  },

  reopenTicket: async (ticketId: string) => {
    return apiClient.post<Ticket>(`/v1/tickets/${ticketId}/reopen`, {});
  },

  getFilters: async () => {
    return apiClient.get<TicketFilter[]>("/v1/tickets/filters");
  },

  getStaffMembers: async () => {
    return apiClient.get<StaffMember[]>("/v1/staff");
  },

  addNote: async (ticketId: string, data: { text: string; attachment?: File }) => {
    return apiClient.post<TicketHistoryEntry>(`/v1/tickets/${ticketId}/notes`, data);
  },
};
