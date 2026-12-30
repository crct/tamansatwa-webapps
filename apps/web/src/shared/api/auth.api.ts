import type { AuthSessionResponse, AuthUser, LoginRequest } from '@tamansatwa/shared';
import { apiRequest } from './http-client';

export function loginApi(body: LoginRequest): Promise<AuthSessionResponse> {
  return apiRequest<AuthSessionResponse>('/auth/login', {
    method: 'POST',
    body,
    skipAuth: true
  });
}

export function logoutApi(refreshToken: string): Promise<{ revoked: boolean }> {
  return apiRequest<{ revoked: boolean }>('/auth/logout', {
    method: 'POST',
    body: { refresh_token: refreshToken }
  });
}

export function fetchMeApi(): Promise<AuthUser> {
  return apiRequest<AuthUser>('/auth/me');
}

export function refreshSessionApi(refreshToken: string): Promise<AuthSessionResponse> {
  return apiRequest<AuthSessionResponse>('/auth/refresh', {
    method: 'POST',
    body: { refresh_token: refreshToken },
    skipAuth: true
  });
}
