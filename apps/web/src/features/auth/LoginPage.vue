<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useMutation } from '@tanstack/vue-query';
import { LoginRequestSchema } from '@tamansatwa/shared';
import { loginApi } from '@/shared/api/auth.api';
import { ApiClientError } from '@/shared/api/http-client';
import AppButton from '@/shared/components/AppButton.vue';
import { useAuthStore } from '@/shared/stores/auth.store';
import { useThemeStore } from '@/shared/stores/theme.store';

const router = useRouter();
const authStore = useAuthStore();
const themeStore = useThemeStore();

const identifier = ref('');
const password = ref('');
const showPassword = ref(false);
const errorMessage = ref('');

const loginMutation = useMutation({
  mutationFn: loginApi,
  onSuccess: async (session) => {
    authStore.setSession(session);
    await router.push('/dashboard');
  },
  onError: (err) => {
    errorMessage.value =
      err instanceof ApiClientError ? err.message : 'Gagal masuk ke CMS.';
  }
});

function handleSubmit(): void {
  errorMessage.value = '';
  const parsed = LoginRequestSchema.safeParse({
    identifier: identifier.value,
    password: password.value
  });
  if (!parsed.success) {
    errorMessage.value = parsed.error.issues[0]?.message ?? 'Input tidak valid.';
    return;
  }
  loginMutation.mutate(parsed.data);
}
</script>

<template>
  <div class="login-screen">
    <form class="login-panel" @submit.prevent="handleSubmit">
      <div class="login-head">
        <img
          :src="themeStore.mode === 'light' ? '/logo-tamansatwa-light.svg' : '/logo-tamansatwa.svg'"
          alt="TAMANSATWA"
          class="login-logo-img"
        />
        <h1>CMS Admin Panel</h1>
        <p>Masuk ke pusat kendali toko &amp; marketplace.</p>
      </div>

      <div v-if="errorMessage" class="login-error" role="alert">
        <i class="ri-error-warning-line" aria-hidden="true"></i>
        <span>{{ errorMessage }}</span>
      </div>

      <div class="cms-form-grid">
        <div class="cms-field">
          <label for="cmsIdentifier">Email atau Nomor HP</label>
          <input
            id="cmsIdentifier"
            v-model="identifier"
            type="text"
            class="cms-input"
            autocomplete="username"
            required
          />
        </div>

        <div class="cms-field">
          <label for="cmsPassword">Password</label>
          <div class="password-field">
            <input
              id="cmsPassword"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              class="cms-input password-field__input"
              autocomplete="current-password"
              required
            />
            <button
              type="button"
              class="password-field__toggle"
              :aria-label="showPassword ? 'Sembunyikan password' : 'Lihat password'"
              @click="showPassword = !showPassword"
            >
              <i :class="showPassword ? 'ri-eye-off-line' : 'ri-eye-line'" aria-hidden="true"></i>
            </button>
          </div>
        </div>

        <AppButton
          type="submit"
          icon="ri-login-box-line"
          :is-loading="loginMutation.isPending.value"
        >
          Masuk ke Dashboard
        </AppButton>
      </div>
    </form>
  </div>
</template>

<style scoped>
.login-screen {
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-5);
  background: var(--bg-canvas);
}

.login-panel {
  width: 100%;
  max-width: 390px;
  background: var(--grad-promo-card);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-xl);
  padding: 28px 24px;
  box-shadow: var(--shadow-card);
}

.login-head {
  text-align: center;
  margin-bottom: var(--space-5);
}

.login-logo-img {
  display: block;
  height: 32px;
  width: auto;
  margin: 0 auto var(--space-3);
}

.login-head h1 {
  margin: 0 0 4px;
  font-size: 19px;
  font-weight: 600;
}

.login-head p {
  margin: 0;
  font-size: 12.5px;
  color: var(--text-secondary);
}

.login-error {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: 9px 12px;
  border-radius: var(--radius-sm);
  background: var(--danger-soft);
  border: 1px solid var(--danger-border);
  color: var(--danger);
  font-size: 12.5px;
  margin-bottom: var(--space-4);
}

.password-field {
  position: relative;
  display: flex;
  align-items: center;
}

.password-field__input {
  width: 100%;
  padding-right: 38px;
}

.password-field__toggle {
  position: absolute;
  right: 8px;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--text-secondary);
  display: grid;
  place-items: center;
  cursor: pointer;
  font-size: 15px;
  transition: color 0.15s ease, background-color 0.15s ease;
}

.password-field__toggle:hover {
  color: var(--text-primary);
  background: rgba(255, 255, 255, 0.06);
}
</style>
