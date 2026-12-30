import { computed } from 'vue';
import { useQuery } from '@tanstack/vue-query';
import type { ManagedUser } from '@tamansatwa/shared';
import { fetchUsersApi } from '@/shared/api/cms.api';
import { useAuthStore } from '@/shared/stores/auth.store';

const STOREFRONT_BASE = 'http://127.0.0.1:5500/apps/storefront/';

function normalizePhone(raw?: string | null): string {
  const digits = String(raw || '').replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('62') && digits.length >= 10) return `0${digits.slice(2)}`;
  if (digits.startsWith('8') && digits.length >= 8) return `0${digits}`;
  return digits;
}

export function resolveUserAvatarUrl(raw?: string | null, roleCode?: string): string {
  const val = String(raw || '').trim();
  if (val) {
    if (val.startsWith('data:image/svg+xml')) return '';
    if (/^https?:\/\//i.test(val) || val.startsWith('/v1/') || val.startsWith('/images/') || val.startsWith('data:')) {
      return val;
    }
    if (val.startsWith('images/')) {
      return `/${val}`;
    }
    return `${STOREFRONT_BASE}${val.replace(/^\/+/, '')}`;
  }
  if (roleCode === 'super_admin') {
    return '/images/avatar/avatar-tamansatwa.svg?v=2';
  }
  return '';
}

export function useUserAvatarLookup() {
  const authStore = useAuthStore();
  const query = useQuery({
    queryKey: ['users', 'avatar-lookup'],
    queryFn: () => fetchUsersApi({ page: 1, page_size: 100 }),
    enabled: computed(() => authStore.hasPermission('users:read')),
    staleTime: 30_000
  });

  function findUserAvatar(criteria: {
    id?: string | null;
    email?: string | null;
    phone?: string | null;
    name?: string | null;
  }): string {
    const items: ManagedUser[] = query.data.value?.items ?? [];
    if (!items.length) return '';

    const targetId = String(criteria.id || '').trim();
    const targetEmail = String(criteria.email || '').trim().toLowerCase();
    const targetPhone = normalizePhone(criteria.phone);
    const hasRealPhone = Boolean(targetPhone && targetPhone !== '081200000000');
    const targetName = String(criteria.name || '').trim().toLowerCase();

    const found = items.find((u) => {
      if (targetId && u.id === targetId) return true;
      if (targetEmail && u.email.toLowerCase() === targetEmail) return true;
      if (hasRealPhone) {
        const uPhone = normalizePhone(u.phone);
        if (uPhone && uPhone !== '081200000000' && uPhone === targetPhone) return true;
      }
      if (targetName && targetName !== 'member tamansatwa' && u.full_name.trim().toLowerCase() === targetName) {
        return true;
      }
      return false;
    });

    if (!found) return '';
    return resolveUserAvatarUrl(found.avatar_url, found.role_code);
  }

  return {
    usersQuery: query,
    findUserAvatar
  };
}
