<script setup lang="ts">
import AppButton from './AppButton.vue';

defineProps<{
  page: number;
  totalPages: number;
  total: number;
  unitLabel?: string;
}>();

const emit = defineEmits<{
  'update:page': [nextPage: number];
}>();
</script>

<template>
  <div v-if="total > 0" class="cms-pagination">
    <span>Total {{ total }} {{ unitLabel ?? 'entri' }} (Hal. {{ page }} / {{ Math.max(1, totalPages) }})</span>
    <div class="pag-actions">
      <AppButton
        variant="secondary"
        size="sm"
        icon="ri-arrow-left-s-line"
        :disabled="page <= 1"
        @click="emit('update:page', page - 1)"
      >
        Sebelumnya
      </AppButton>
      <AppButton
        variant="secondary"
        size="sm"
        :disabled="page >= totalPages"
        @click="emit('update:page', page + 1)"
      >
        Berikutnya
      </AppButton>
    </div>
  </div>
</template>

<style scoped>
.pag-actions {
  display: flex;
  gap: 8px;
}
</style>
