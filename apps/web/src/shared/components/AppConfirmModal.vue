<script setup lang="ts">
import AppButton from './AppButton.vue';

withDefaults(
  defineProps<{
    isOpen: boolean;
    title: string;
    description: string;
    confirmLabel?: string;
    confirmVariant?: 'primary' | 'secondary' | 'danger';
    confirmIcon?: string;
    isLoading?: boolean;
  }>(),
  {
    confirmLabel: 'Ya, Hapus',
    confirmVariant: 'danger',
    confirmIcon: 'ri-delete-bin-line',
    isLoading: false
  }
);

const emit = defineEmits<{
  cancel: [];
  confirm: [];
}>();
</script>

<template>
  <div v-if="isOpen" class="cms-modal-backdrop" role="dialog" aria-modal="true" @click.self="emit('cancel')">
    <div class="cms-modal-panel">
      <h3 class="confirm-title">{{ title }}</h3>
      <p class="confirm-desc">{{ description }}</p>
      <slot />
      <div class="confirm-actions">
        <AppButton variant="secondary" :disabled="isLoading" @click="emit('cancel')">
          Batal
        </AppButton>
        <AppButton
          :variant="confirmVariant"
          :icon="confirmIcon"
          :is-loading="isLoading"
          @click="emit('confirm')"
        >
          {{ confirmLabel }}
        </AppButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.confirm-title {
  margin: 0 0 var(--space-2);
  font-size: 17px;
  color: var(--text-primary);
}

.confirm-desc {
  margin: 0 0 var(--space-5);
  font-size: 13.5px;
  color: var(--text-secondary);
}

.confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-3);
}
</style>
