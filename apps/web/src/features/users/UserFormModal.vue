<script setup lang="ts">
import { reactive, watch } from 'vue';
import {
  CreateManagedUserRequestSchema,
  USER_ROLES,
  UpdateManagedUserRequestSchema,
  type CreateManagedUserRequest,
  type ManagedUser,
  type UpdateManagedUserRequest,
  type UserRole
} from '@tamansatwa/shared';
import AppButton from '@/shared/components/AppButton.vue';
import AppSelect from '@/shared/components/AppSelect.vue';

const props = defineProps<{
  isOpen: boolean;
  editingItem: ManagedUser | null;
  isLoading: boolean;
  errorMessage: string;
}>();

const emit = defineEmits<{
  close: [];
  create: [payload: CreateManagedUserRequest];
  update: [payload: { id: string; body: UpdateManagedUserRequest }];
  validationError: [message: string];
}>();

const form = reactive({
  email: '',
  phone: '',
  full_name: '',
  password: '',
  role_code: 'seller_member' as UserRole,
  city: 'Depok',
  is_verified: false,
  is_active: true
});

watch(
  () => props.editingItem,
  (item) => {
    if (item) {
      Object.assign(form, {
        email: item.email,
        phone: item.phone ?? '',
        full_name: item.full_name,
        password: '',
        role_code: item.role_code,
        city: item.city,
        is_verified: item.is_verified,
        is_active: item.is_active
      });
    } else {
      Object.assign(form, {
        email: '',
        phone: '',
        full_name: '',
        password: '',
        role_code: 'seller_member',
        city: 'Depok',
        is_verified: false,
        is_active: true
      });
    }
  },
  { immediate: true }
);

function handleSave(): void {
  if (props.editingItem) {
    const parsed = UpdateManagedUserRequestSchema.safeParse({
      phone: form.phone.trim() || null,
      full_name: form.full_name,
      role_code: form.role_code,
      city: form.city,
      is_verified: form.is_verified,
      is_active: form.is_active
    });
    if (!parsed.success) {
      emit('validationError', parsed.error.issues[0]?.message ?? 'Input pengguna tidak valid.');
      return;
    }
    emit('update', { id: props.editingItem.id, body: parsed.data });
    return;
  }

  const parsed = CreateManagedUserRequestSchema.safeParse({
    ...form,
    phone: form.phone.trim() || null
  });
  if (!parsed.success) {
    emit('validationError', parsed.error.issues[0]?.message ?? 'Input pengguna baru tidak valid.');
    return;
  }
  emit('create', parsed.data);
}
</script>

<template>
  <div v-if="isOpen" class="cms-modal-backdrop" @click.self="emit('close')">
    <div class="cms-modal-panel">
      <h2 class="modal-title">
        {{ editingItem ? 'Edit Pengguna & Verifikasi Seller' : 'Tambah Pengguna / Seller Baru' }}
      </h2>

      <div v-if="errorMessage" class="err-banner">{{ errorMessage }}</div>

      <form class="cms-form-grid" @submit.prevent="handleSave">
        <div class="cms-field">
          <label>Nama Lengkap / Nama Toko</label>
          <input v-model="form.full_name" type="text" class="cms-input" required />
        </div>

        <div class="two-col">
          <div class="cms-field">
            <label>Email</label>
            <input
              v-model="form.email"
              type="email"
              class="cms-input"
              :disabled="Boolean(editingItem)"
              required
            />
          </div>
          <div class="cms-field">
            <label>WhatsApp / HP</label>
            <input v-model="form.phone" type="text" class="cms-input" />
          </div>
        </div>

        <div v-if="!editingItem" class="cms-field">
          <label>Password Awal</label>
          <input v-model="form.password" type="password" class="cms-input" minlength="6" required />
        </div>

        <div class="two-col">
          <div class="cms-field">
            <label>Peran (Role)</label>
            <AppSelect v-model="form.role_code" :options="USER_ROLES" />
          </div>
          <div class="cms-field">
            <label>Kota Domisili</label>
            <input v-model="form.city" type="text" class="cms-input" required />
          </div>
        </div>

        <label class="check-line">
          <input v-model="form.is_verified" type="checkbox" />
          <span>Verified Member (tampilkan lencana centang hijau di Storefront)</span>
        </label>

        <label class="check-line">
          <input v-model="form.is_active" type="checkbox" />
          <span>Akun Aktif (tidak di-suspend)</span>
        </label>

        <div class="modal-actions">
          <AppButton variant="secondary" @click="emit('close')">Batal</AppButton>
          <AppButton type="submit" icon="ri-save-line" :is-loading="isLoading">
            Simpan Pengguna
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
