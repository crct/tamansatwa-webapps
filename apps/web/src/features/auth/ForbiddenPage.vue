<script setup lang="ts">
import { useRouter } from 'vue-router';
import AppButton from '@/shared/components/AppButton.vue';
import AppShell from '@/shared/components/AppShell.vue';

const router = useRouter();
</script>

<template>
  <AppShell>
    <div class="cms-card cms-state-box">
      <i class="ri-lock-2-line forbidden-icon" aria-hidden="true"></i>
      <h2>Akses Ditolak (403)</h2>
      <p>Akun Anda tidak memiliki izin untuk membuka halaman ini.</p>
      <AppButton icon="ri-arrow-left-line" @click="router.push('/dashboard')">
        Kembali ke Dashboard
      </AppButton>
    </div>
  </AppShell>
</template>

<style scoped>
.forbidden-icon {
  font-size: 36px;
  color: var(--danger);
}
</style>
