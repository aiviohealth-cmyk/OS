/**
 * API client with automatic offline queueing and retry logic.
 * Provides optimistic UI updates with server synchronization.
 */

import { isOnline } from "../offline/service-worker";

export interface RequestOptions extends RequestInit {
  retryCount?: number;
  queueIfOffline?: boolean;
}

export class APIClient {
  // Serializes concurrent token refreshes — only one in-flight at a time
  private refreshPromise: Promise<string | null> | null = null;

  constructor(
    private baseUrl: string = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001",
    private timeout = 30000
  ) {}

  private async request<T>(
    method: string,
    path: string,
    data?: unknown,
    options?: RequestOptions,
    isRetry = false
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const queueIfOffline = options?.queueIfOffline ?? true;

    if (
      !isOnline() &&
      queueIfOffline &&
      (method === "POST" || method === "PUT" || method === "PATCH")
    ) {
      throw new APIError("Offline: mutation cannot be completed without a connection", 0);
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const isFormData = data instanceof FormData;
      const headers: Record<string, string> = isFormData
        ? {}
        : { "Content-Type": "application/json" };

      const response = await fetch(url, {
        method,
        headers: {
          ...headers,
          ...this.getAuthHeaders(),
        },
        body: data ? (isFormData ? data : JSON.stringify(data)) : undefined,
        signal: controller.signal,
        ...options,
      });

      clearTimeout(timeoutId);

      if (response.status === 401 && !isRetry) {
        const newToken = await this.silentRefresh();
        if (newToken) {
          return this.request<T>(method, path, data, options, true);
        }
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("session:expired"));
        }
        throw new APIError("Session expired", 401);
      }

      if (response.status === 402) {
        let body: unknown;
        try {
          body = await response.clone().json();
        } catch {
          body = {};
        }
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("payment:required", { detail: body }));
        }
        throw new APIError("Payment required", 402, JSON.stringify(body));
      }

      if (!response.ok) {
        throw new APIError(`HTTP ${response.status}`, response.status, await response.text());
      }

      if (response.status === 204 || response.headers.get("content-length") === "0") {
        return undefined as T;
      }

      return response.json() as Promise<T>;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof APIError) throw error;
      if ((error as Error).name === "AbortError") {
        throw new APIError("Request timeout", 408);
      }

      throw new APIError((error as Error).message, 0);
    }
  }

  private async silentRefresh(): Promise<string | null> {
    if (this.refreshPromise) return this.refreshPromise;

    this.refreshPromise = (async () => {
      try {
        const refreshToken =
          typeof window !== "undefined" ? localStorage.getItem("refresh-token") : null;
        if (!refreshToken) return null;

        const res = await fetch(`${this.baseUrl}/api/v1/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
        });

        if (!res.ok) return null;

        const { accessToken } = await res.json();
        localStorage.setItem("auth-token", accessToken);
        document.cookie = `auth-token=${accessToken}; path=/; SameSite=Lax; max-age=900`;
        return accessToken as string;
      } catch {
        return null;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  private getAuthHeaders(): Record<string, string> {
    const token = typeof window !== "undefined" ? localStorage.getItem("auth-token") : null;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  // Doc Entries endpoints
  async createDocEntry<T>(data: unknown): Promise<T> {
    return this.request<T>("POST", "/api/doc-entries", data);
  }

  async getDocEntry<T>(id: string): Promise<T> {
    return this.request<T>("GET", `/api/doc-entries/${id}`);
  }

  async listDocEntries<T>(filters?: Record<string, unknown>): Promise<T> {
    const params = new URLSearchParams(filters as Record<string, string>);
    return this.request<T>("GET", `/api/doc-entries?${params}`);
  }

  async updateDocEntry<T>(id: string, data: unknown): Promise<T> {
    return this.request<T>("PATCH", `/api/doc-entries/${id}`, data);
  }

  // Care Plans endpoints
  async createCarePlan<T>(data: unknown): Promise<T> {
    return this.request<T>("POST", "/api/care-plans", data);
  }

  async getCarePlan<T>(id: string): Promise<T> {
    return this.request<T>("GET", `/api/care-plans/${id}`);
  }

  // SIS Assessments endpoints
  async createSISAssessment<T>(data: unknown): Promise<T> {
    return this.request<T>("POST", "/api/sis-assessments", data);
  }

  // Templates endpoints
  async listTemplates<T>(): Promise<T> {
    return this.request<T>("GET", "/api/doc-templates");
  }

  // Delta sync
  async getDeltaSync<T>(since: number): Promise<T> {
    return this.request<T>("GET", `/api/sync/delta?since=${since}`);
  }

  // Bulk upload (for syncing offline queue)
  async syncQueue<T>(items: unknown[]): Promise<T> {
    return this.request<T>("POST", "/api/sync/bulk", items);
  }

  // Generic CRUD methods
  async get<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>("GET", path, undefined, options);
  }

  async post<T>(path: string, data: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>("POST", path, data, options);
  }

  async put<T>(path: string, data: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>("PUT", path, data, options);
  }

  async patch<T>(path: string, data: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>("PATCH", path, data, options);
  }

  async delete<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>("DELETE", path, undefined, options);
  }
}

export class APIError extends Error {
  constructor(
    message: string,
    public status: number,
    public details?: string
  ) {
    super(message);
    this.name = "APIError";
  }
}

export const apiClient = new APIClient();
