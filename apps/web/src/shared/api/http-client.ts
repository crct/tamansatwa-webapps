import {
  AuthSessionResponseSchema,
  ErrorEnvelopeSchema,
  type AuthSessionResponse
} from '@tamansatwa/shared';
import { useAuthStore } from '@/shared/stores/auth.store';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/v1';
let inflightRefresh: Promise<AuthSessionResponse | null> | null = null;

async function performTokenRefresh(refreshToken: string): Promise<AuthSessionResponse | null> {
  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: refreshToken })
  });
  if (!response.ok) {
    return null;
  }
  const json: unknown = await response.json();
  const parsed = AuthSessionResponseSchema.safeParse(json);
  return parsed.success ? parsed.data : null;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  skipAuth?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const authStore = useAuthStore();
  const url = new URL(`${API_BASE_URL}${path}`, window.location.origin);

  if (options.query) {
    for (const [key, value] of Object.entries(options.query)) {
      if (value !== undefined && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  const execute = async (token?: string): Promise<Response> => {
    const headers: Record<string, string> = {};
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (!options.skipAuth && token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return fetch(url.toString(), {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined
    });
  };

  let response = await execute(authStore.session?.access_token);

  if (response.status === 401 && !options.skipAuth && authStore.session?.refresh_token) {
    if (!inflightRefresh) {
      const rt = authStore.session.refresh_token;
      inflightRefresh = performTokenRefresh(rt).finally(() => {
        inflightRefresh = null;
      });
    }
    const refreshed = await inflightRefresh;
    if (refreshed) {
      authStore.setSession(refreshed);
      response = await execute(refreshed.access_token);
    } else {
      authStore.setSession(null);
    }
  }

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const errParsed = ErrorEnvelopeSchema.safeParse(payload);
    if (errParsed.success) {
      throw new ApiClientError(
        response.status,
        errParsed.data.code,
        errParsed.data.message,
        errParsed.data.details
      );
    }
    throw new ApiClientError(response.status, 'HTTP_ERROR', 'Permintaan ke server gagal.');
  }

  return payload as T;
}
