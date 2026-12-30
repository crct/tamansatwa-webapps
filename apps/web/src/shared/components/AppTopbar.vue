<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { logoutApi } from '@/shared/api/auth.api';
import { ApiClientError, apiRequest } from '@/shared/api/http-client';
import { cmsSoundEnabled, toggleCmsNotifSound } from '@/shared/lib/notif-sound';
import { resolveUserAvatarUrl } from '@/shared/lib/user-avatars';
import { useAuthStore } from '@/shared/stores/auth.store';
import { useThemeStore } from '@/shared/stores/theme.store';

defineProps<{
  title: string;
}>();

const router = useRouter();
const authStore = useAuthStore();
const themeStore = useThemeStore();
const searchQuery = ref('');
const showProfileMenu = ref(false);
const showPasswordModal = ref(false);
const isChangingPassword = ref(false);
const passwordError = ref('');
const passwordSuccess = ref('');
const passwordForm = reactive({
  current_password: '',
  new_password: '',
  confirm_password: ''
});

const userInitials = computed(() => {
  const name = authStore.currentUser?.full_name ?? 'Admin';
  return name
    .split(' ')
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');
});

const adminAvatarSrc = computed(() => {
  const u = authStore.currentUser;
  const resolved = resolveUserAvatarUrl(u?.avatar_url, u?.role_code);
  if (resolved) return resolved;
  return '/images/avatar/avatar-tamansatwa.svg?v=2';
});

const isLogoAvatar = computed(() => adminAvatarSrc.value.includes('avatar-tamansatwa.svg'));

function handleGlobalSearch(): void {
  const q = searchQuery.value.trim();
  if (!q) return;
  void router.push({ path: '/orders', query: { q } });
}

async function handleLogout(): Promise<void> {
  showProfileMenu.value = false;
  const rt = authStore.session?.refresh_token;
  if (rt) {
    await logoutApi(rt).catch(() => null);
  }
  authStore.setSession(null);
  await router.push('/login');
}

function openPasswordModal(): void {
  showProfileMenu.value = false;
  passwordError.value = '';
  passwordSuccess.value = '';
  passwordForm.current_password = '';
  passwordForm.new_password = '';
  passwordForm.confirm_password = '';
  showPasswordModal.value = true;
}

async function handleChangePassword(): Promise<void> {
  passwordError.value = '';
  passwordSuccess.value = '';
  if (!passwordForm.current_password) {
    passwordError.value = 'Masukkan password lama Anda.';
    return;
  }
  if (passwordForm.new_password.length < 8) {
    passwordError.value = 'Password baru minimal 8 karakter.';
    return;
  }
  if (passwordForm.new_password !== passwordForm.confirm_password) {
    passwordError.value = 'Konfirmasi password baru tidak cocok.';
    return;
  }
  isChangingPassword.value = true;
  try {
    await apiRequest('/auth/me', {
      method: 'PATCH',
      body: {
        current_password: passwordForm.current_password,
        password: passwordForm.new_password
      }
    });
    passwordSuccess.value = 'Password berhasil diperbarui. Mengalihkan ke halaman login...';
    setTimeout(() => {
      showPasswordModal.value = false;
      authStore.setSession(null);
      void router.push('/login');
    }, 1200);
  } catch (err) {
    passwordError.value =
      err instanceof ApiClientError ? err.message : 'Gagal memperbarui password.';
  } finally {
    isChangingPassword.value = false;
  }
}
</script>

<template>
  <header class="nx-topbar">
    <h1 class="nx-topbar__title">{{ title }}</h1>

    <div v-if="$slots['topbar-actions']" class="nx-topbar__actions">
      <slot name="topbar-actions" />
    </div>

    <form class="cms-search-box nx-topbar__search" @submit.prevent="handleGlobalSearch">
      <i class="ri-search-line" aria-hidden="true"></i>
      <input v-model="searchQuery" type="search" placeholder="Search Anything..." />
    </form>

    <div class="nx-topbar__right">
      <button
        type="button"
        class="nx-icon-circle"
        :aria-label="themeStore.mode === 'dark' ? 'Mode terang' : 'Mode gelap'"
        @click="themeStore.toggleTheme"
      >
        <i
          :class="themeStore.mode === 'dark' ? 'ri-time-line' : 'ri-sun-line'"
          aria-hidden="true"
        ></i>
      </button>
      <button
        type="button"
        class="nx-icon-circle"
        :class="{ 'is-muted': !cmsSoundEnabled }"
        :title="cmsSoundEnabled ? 'Suara notifikasi aktif (klik untuk matikan)' : 'Suara notifikasi nonaktif (klik untuk aktifkan)'"
        :aria-label="cmsSoundEnabled ? 'Matikan suara notifikasi' : 'Aktifkan suara notifikasi'"
        @click="toggleCmsNotifSound"
      >
        <i
          :class="cmsSoundEnabled ? 'ri-volume-up-line' : 'ri-volume-mute-line'"
          aria-hidden="true"
        ></i>
      </button>
      <RouterLink to="/orders" class="nx-icon-circle" aria-label="Pesanan masuk">
        <i class="ri-notification-4-line" aria-hidden="true"></i>
      </RouterLink>
      <div class="nx-profile-wrap">
        <button
          type="button"
          class="nx-avatar-btn"
          :class="{ 'has-image': Boolean(adminAvatarSrc), 'is-logo': isLogoAvatar }"
          :title="authStore.currentUser?.email ?? 'Akun Admin'"
          aria-label="Menu akun admin"
          @click="showProfileMenu = !showProfileMenu"
        >
          <img
            v-if="adminAvatarSrc"
            :src="adminAvatarSrc"
            :alt="authStore.currentUser?.full_name ?? 'Admin TAMANSATWA'"
            class="nx-avatar-img"
          />
          <span v-else>{{ userInitials }}</span>
        </button>

        <div v-if="showProfileMenu" class="nx-profile-menu" role="menu">
          <div class="nx-profile-menu__head">
            <strong>{{ authStore.currentUser?.full_name ?? 'Admin' }}</strong>
            <span>{{ authStore.currentUser?.email ?? '' }}</span>
          </div>
          <button
            type="button"
            class="nx-profile-menu__item"
            role="menuitem"
            @click="showProfileMenu = false; void router.push({ path: '/settings', query: { tab: 'admin' } })"
          >
            <i class="ri-user-settings-line" aria-hidden="true"></i>
            <span>Profil &amp; Akun Admin</span>
          </button>
          <button type="button" class="nx-profile-menu__item" role="menuitem" @click="openPasswordModal">
            <i class="ri-lock-password-line" aria-hidden="true"></i>
            <span>Ganti Password</span>
          </button>
          <button type="button" class="nx-profile-menu__item is-danger" role="menuitem" @click="handleLogout">
            <i class="ri-logout-box-r-line" aria-hidden="true"></i>
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </div>
  </header>

  <Teleport to="body">
    <div
      v-if="showPasswordModal"
      class="nx-pw-backdrop"
      role="dialog"
      aria-modal="true"
      @click.self="showPasswordModal = false"
    >
      <div class="nx-pw-modal">
        <div class="nx-pw-modal__head">
          <h3>Ganti Password Admin</h3>
          <button type="button" class="nx-pw-close" aria-label="Tutup" @click="showPasswordModal = false">
            <i class="ri-close-line"></i>
          </button>
        </div>
        <form class="nx-pw-form" @submit.prevent="handleChangePassword">
          <p class="nx-pw-hint">Setelah password diubah, semua sesi lama akan otomatis dicabut dan Anda perlu masuk ulang.</p>
          <div v-if="passwordError" class="nx-pw-alert is-err">{{ passwordError }}</div>
          <div v-if="passwordSuccess" class="nx-pw-alert is-ok">{{ passwordSuccess }}</div>
          <label class="nx-pw-field">
            <span>Password Lama</span>
            <input v-model="passwordForm.current_password" type="password" class="cms-input" autocomplete="current-password" required />
          </label>
          <label class="nx-pw-field">
            <span>Password Baru (min. 8 karakter)</span>
            <input v-model="passwordForm.new_password" type="password" class="cms-input" minlength="8" autocomplete="new-password" required />
          </label>
          <label class="nx-pw-field">
            <span>Konfirmasi Password Baru</span>
            <input v-model="passwordForm.confirm_password" type="password" class="cms-input" minlength="8" autocomplete="new-password" required />
          </label>
          <div class="nx-pw-actions">
            <button type="button" class="nx-pw-btn is-secondary" @click="showPasswordModal = false">Batal</button>
            <button type="submit" class="nx-pw-btn is-primary" :disabled="isChangingPassword">
              {{ isChangingPassword ? 'Menyimpan...' : 'Simpan Password' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.nx-topbar {
  flex-shrink: 0;
  height: 50px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 8px 10px;
  border-bottom: 1px solid var(--border-subtle);
  margin-bottom: 14px;
}

.nx-topbar__title {
  margin: 0 auto 0 0;
  font-size: 15.5px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
}

.nx-topbar__search {
  width: 260px;
  min-width: 160px;
}

.nx-topbar__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.nx-topbar__right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.nx-icon-circle {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--surface);
  border: 1px solid var(--border-default);
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  cursor: pointer;
}

.nx-icon-circle:hover {
  color: var(--text-primary);
  border-color: var(--border-strong);
}

.nx-avatar-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--accent);
  border: 2px solid var(--accent-border);
  color: var(--text-on-accent);
  font-size: 11.5px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: 0;
  cursor: pointer;
}

.nx-avatar-btn.has-image {
  background: var(--surface-elevated);
  border: 1px solid var(--border-default);
}

.nx-avatar-btn.is-logo {
  background: #323232;
  border: 1px solid var(--border-default);
  padding: 6px;
}

.nx-avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.nx-avatar-btn.is-logo .nx-avatar-img {
  object-fit: contain;
}

.nx-profile-wrap {
  position: relative;
}

.nx-profile-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 60;
  min-width: 220px;
  border-radius: 12px;
  background: #14191e;
  border: 1px solid var(--border-default);
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.45);
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.nx-profile-menu__head {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border-subtle);
  margin-bottom: 4px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.nx-profile-menu__head strong {
  font-size: 12.5px;
  color: var(--text-primary);
}

.nx-profile-menu__head span {
  font-size: 11px;
  color: var(--text-secondary);
}

.nx-profile-menu__item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--text-primary);
  font-size: 12.5px;
  cursor: pointer;
  text-align: left;
}

.nx-profile-menu__item:hover {
  background: rgba(255, 255, 255, 0.06);
}

.nx-profile-menu__item.is-danger {
  color: #f87171;
}

.nx-pw-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: rgba(5, 8, 12, 0.78);
  backdrop-filter: blur(5px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.nx-pw-modal {
  width: min(420px, 100%);
  border-radius: 16px;
  background: #121619;
  border: 1px solid rgba(255, 255, 255, 0.12);
  overflow: hidden;
  box-shadow: 0 22px 50px rgba(0, 0, 0, 0.55);
}

.nx-pw-modal__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.nx-pw-modal__head h3 {
  margin: 0;
  font-size: 15px;
  color: #f8fafc;
}

.nx-pw-close {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: #f8fafc;
  cursor: pointer;
}

.nx-pw-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 18px 18px;
}

.nx-pw-hint {
  margin: 0;
  font-size: 12px;
  color: #94a3b8;
  line-height: 1.45;
}

.nx-pw-alert {
  padding: 9px 12px;
  border-radius: 8px;
  font-size: 12.5px;
}

.nx-pw-alert.is-err {
  background: rgba(239, 68, 68, 0.14);
  border: 1px solid rgba(239, 68, 68, 0.35);
  color: #fca5a5;
}

.nx-pw-alert.is-ok {
  background: rgba(46, 184, 114, 0.15);
  border: 1px solid rgba(46, 184, 114, 0.4);
  color: #4ade80;
}

.nx-pw-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 12px;
  color: #cbd5e1;
}

.nx-pw-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
}

.nx-pw-btn {
  padding: 9px 15px;
  border-radius: 9px;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
}

.nx-pw-btn.is-secondary {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.12);
  color: #e2e8f0;
}

.nx-pw-btn.is-primary {
  background: #2eb872;
  color: #052e16;
}

.nx-pw-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
