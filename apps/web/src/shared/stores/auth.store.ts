import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import {
  AuthSessionResponseSchema,
  type AuthSessionResponse,
  type AuthUser,
  type PermissionCode
} from '@tamansatwa/shared';

const SESSION_KEY = 'tamansatwa_cms_session';

function readStoredSession(): AuthSessionResponse | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = AuthSessionResponseSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export const useAuthStore = defineStore('auth', () => {
  const session = ref<AuthSessionResponse | null>(readStoredSession());

  const isAuthenticated = computed(() => Boolean(session.value?.access_token));
  const currentUser = computed<AuthUser | null>(() => session.value?.user ?? null);

  function setSession(next: AuthSessionResponse | null): void {
    session.value = next;
    if (next) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }

  function hasPermission(code: PermissionCode): boolean {
    return Boolean(session.value?.user.permissions.includes(code));
  }

  return {
    session,
    isAuthenticated,
    currentUser,
    setSession,
    hasPermission
  };
});
