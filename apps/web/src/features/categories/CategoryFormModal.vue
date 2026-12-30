<script setup lang="ts">
import { reactive, watch } from 'vue';
import {
  CATEGORY_SCOPES,
  CreateCategoryRequestSchema,
  type CategoryScope,
  type CreateCategoryRequest,
  type MasterCategory
} from '@tamansatwa/shared';
import AppButton from '@/shared/components/AppButton.vue';
import AppSelect from '@/shared/components/AppSelect.vue';

const props = defineProps<{
  isOpen: boolean;
  editingItem: MasterCategory | null;
  isLoading: boolean;
  errorMessage: string;
}>();

const emit = defineEmits<{
  close: [];
  submit: [payload: CreateCategoryRequest];
  validationError: [message: string];
}>();

const form = reactive({
  scope: 'marketplace' as CategoryScope,
  slug: '',
  name: '',
  parent_slug: '',
  icon_class: 'ri-price-tag-3-line',
  sort_order: 10,
  is_active: true
});

watch(
  () => props.editingItem,
  (item) => {
    if (item) {
      Object.assign(form, {
        scope: item.scope,
        slug: item.slug,
        name: item.name,
        parent_slug: item.parent_slug ?? '',
        icon_class: item.icon_class,
        sort_order: item.sort_order,
        is_active: item.is_active
      });
    } else {
      Object.assign(form, {
        scope: 'marketplace',
        slug: '',
        name: '',
        parent_slug: '',
        icon_class: 'ri-price-tag-3-line',
        sort_order: 10,
        is_active: true
      });
    }
  },
  { immediate: true }
);

function handleSave(): void {
  const parsed = CreateCategoryRequestSchema.safeParse({
    ...form,
    parent_slug: form.parent_slug.trim() || null
  });
  if (!parsed.success) {
    emit('validationError', parsed.error.issues[0]?.message ?? 'Input kategori tidak valid.');
    return;
  }
  emit('submit', parsed.data);
}
</script>

<template>
  <div v-if="isOpen" class="cms-modal-backdrop" @click.self="emit('close')">
    <div class="cms-modal-panel">
      <h2 class="modal-title">
        {{ editingItem ? 'Edit Master Kategori' : 'Tambah Master Kategori Baru' }}
      </h2>

      <div v-if="errorMessage" class="err-banner">{{ errorMessage }}</div>

      <form class="cms-form-grid" @submit.prevent="handleSave">
        <div class="two-col">
          <div class="cms-field">
            <label>Scope</label>
            <AppSelect v-model="form.scope" :options="CATEGORY_SCOPES" />
          </div>
          <div class="cms-field">
            <label>Urutan Tampil</label>
            <input v-model.number="form.sort_order" type="number" min="0" class="cms-input" required />
          </div>
        </div>

        <div class="two-col">
          <div class="cms-field">
            <label>Nama Kategori</label>
            <input v-model="form.name" type="text" class="cms-input" required />
          </div>
          <div class="cms-field">
            <label>Slug (huruf kecil &amp; strip)</label>
            <input v-model="form.slug" type="text" class="cms-input" placeholder="contoh: makanan-kucing" required />
          </div>
        </div>

        <div class="two-col">
          <div class="cms-field">
            <label>Ikon RemixIcon</label>
            <input v-model="form.icon_class" type="text" class="cms-input" required />
          </div>
          <div class="cms-field">
            <label>Parent Slug (Opsional)</label>
            <input v-model="form.parent_slug" type="text" class="cms-input" placeholder="kosongkan jika utama" />
          </div>
        </div>

        <label class="check-line">
          <input v-model="form.is_active" type="checkbox" />
          <span>Kategori Aktif di Storefront</span>
        </label>

        <div class="modal-actions">
          <AppButton variant="secondary" @click="emit('close')">Batal</AppButton>
          <AppButton type="submit" icon="ri-save-line" :is-loading="isLoading">
            Simpan Kategori
          </AppButton>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.modal-title {
  margin: 0 0 12px;
  font-size: 16px;
  font-weight: 600;
}

.two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.check-line {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  cursor: pointer;
}

.err-banner {
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  background: var(--danger-soft);
  border: 1px solid var(--danger-border);
  color: var(--danger);
  font-size: 12px;
  margin-bottom: 10px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 6px;
}
</style>
