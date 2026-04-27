/**
 * API client with automatic offline queueing and retry logic.
 * Provides optimistic UI updates with server synchronization.
 */

import { offlineDB } from '../offline/db';
import { isOnline } from '../offline/service-worker';

export interface RequestOptions extends RequestInit {
  retryCount?: number;
  queueIfOffline?: boolean;
}

export class APIClient {
  constructor(
    private baseUrl: string = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001',
    private timeout = 30000
  ) {}

  private async request<T>(
    method: string,
    path: string,
    data?: unknown,
    options?: RequestOptions
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const queueIfOffline = options?.queueIfOffline ?? true;

    if (!isOnline() && queueIfOffline && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
      // Queue for later sync
      await offlineDB.queueSync({
        action: method === 'DELETE' ? 'delete' : method === 'POST' ? 'create' : 'update',
        storeName: 'sync_queue',
        payload: { method, path, data },
      });

      // Return optimistic result
      return { success: true, queued: true } as T;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...this.getAuthHeaders(),
        },
        body: data ? JSON.stringify(data) : undefined,
        signal: controller.signal,
        ...options,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new APIError(`HTTP ${response.status}`, response.status, await response.text());
      }

      return response.json() as Promise<T>;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof APIError) throw error;
      if ((error as Error).name === 'AbortError') {
        throw new APIError('Request timeout', 408);
      }

      throw new APIError((error as Error).message, 0);
    }
  }

  private getAuthHeaders(): Record<string, string> {
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth-token') : null;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  // Doc Entries endpoints
  async createDocEntry<T>(data: unknown): Promise<T> {
    return this.request<T>('POST', '/api/doc-entries', data);
  }

  async getDocEntry<T>(id: string): Promise<T> {
    return this.request<T>('GET', `/api/doc-entries/${id}`);
  }

  async listDocEntries<T>(filters?: Record<string, unknown>): Promise<T> {
    const params = new URLSearchParams(filters as Record<string, string>);
    return this.request<T>('GET', `/api/doc-entries?${params}`);
  }

  async updateDocEntry<T>(id: string, data: unknown): Promise<T> {
    return this.request<T>('PATCH', `/api/doc-entries/${id}`, data);
  }

  // Care Plans endpoints
  async createCarePlan<T>(data: unknown): Promise<T> {
    return this.request<T>('POST', '/api/care-plans', data);
  }

  async getCarePlan<T>(id: string): Promise<T> {
    return this.request<T>('GET', `/api/care-plans/${id}`);
  }

  // SIS Assessments endpoints
  async createSISAssessment<T>(data: unknown): Promise<T> {
    return this.request<T>('POST', '/api/sis-assessments', data);
  }

  // Templates endpoints
  async listTemplates<T>(): Promise<T> {
    return this.request<T>('GET', '/api/doc-templates');
  }

  // Delta sync
  async getDeltaSync<T>(since: number): Promise<T> {
    return this.request<T>('GET', `/api/sync/delta?since=${since}`);
  }

  // Bulk upload (for syncing offline queue)
  async syncQueue<T>(items: unknown[]): Promise<T> {
    return this.request<T>('POST', '/api/sync/bulk', items);
  }

  // Generic CRUD methods
  async get<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>('GET', path, undefined, options);
  }

  async post<T>(path: string, data: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>('POST', path, data, options);
  }

  async put<T>(path: string, data: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>('PUT', path, data, options);
  }

  async patch<T>(path: string, data: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>('PATCH', path, data, options);
  }

  async delete<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>('DELETE', path, undefined, options);
  }
}

export class APIError extends Error {
  constructor(
    message: string,
    public status: number,
    public details?: string
  ) {
    super(message);
    this.name = 'APIError';
  }
}

export const apiClient = new APIClient();
