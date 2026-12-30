<script setup lang="ts">
import { reactive, watch } from 'vue';
import {
  CreateNotificationRequestSchema,
  NOTIFICATION_AUDIENCES,
  NOTIFICATION_TYPES,
  type BroadcastNotification,
  type CreateNotificationRequest,
  type NotificationAudience,
  type NotificationType
} from '@tamansatwa/shared';
import AppButton from '@/shared/components/AppButton.vue';
import AppImageUpload from '@/shared/components/AppImageUpload.vue';
import AppSimpleEditor from '@/shared/components/AppSimpleEditor.vue';
import AppSelect from '@/shared/components/AppSelect.vue';

const props = defineProps<{
  isOpen: boolean;
  editingItem: BroadcastNotification | null;
  isLoading: boolean;
  errorMessage: string;
}>();

const emit = defineEmits<{
  close: [];
  submit: [payload: CreateNotificationRequest];
  validationError: [message: string];
}>();

const form = reactive({
  notif_type: 'promo' as NotificationType,
  target_audience: 'all' as NotificationAudience,
  title: '',
  message: '',
  image_url: '',
  cta_label: '',
  action_url: 'index.html',
  start_date: '',
  end_date: '',
  is_published: true,
  client_name: '',
  contact_person: ''
});

watch(
  () => props.editingItem,
  (item) => {
    if (item) {
      Object.assign(form, {
        notif_type: item.notif_type,
        target_audience: item.target_audience,
        title: item.title,
        message: item.message,
        image_url: item.image_url ?? '',
        cta_label: item.cta_label ?? '',
        action_url: item.action_url,
        start_date: item.start_date ?? '',
        end_date: item.end_date ?? '',
        is_published: item.is_published,
        client_name: item.client_name ?? '',
        contact_person: item.contact_person ?? ''
      });
    } else {
      Object.assign(form, {
        notif_type: 'promo',
        target_audience: 'all',
        title: '',
        message: '',
        image_url: '',
        cta_label: '',
        action_url: 'index.html',
        start_date: '',
        end_date: '',
        is_published: true,
        client_name: '',
        contact_person: ''
      });
    }
  },
  { immediate: true }
);

function handleSave(): void {
  const payload = {
    ...form,
    image_url: form.image_url.trim() || null,
    cta_label: form.cta_label.trim() || null,
    start_date: form.start_date.trim() || null,
    end_date: form.end_date.trim() || null,
    client_name: form.client_name.trim() || null,
    contact_person: form.contact_person.trim() || null
  };
  const parsed = CreateNotificationRequestSchema.safeParse(payload);
  if (!parsed.success) {
    emit('validationError', parsed.error.issues[0]?.message ?? 'Input notifikasi tidak valid.');
    return;
  }
  emit('submit', parsed.data);
}
</script>

<template>
  <div v-if="isOpen" class="cms-modal-backdrop" @click.self="emit('close')">
    <div class="cms-modal-panel">
      <h2 class="modal-title">
        {{ editingItem ? 'Edit Broadcast Notifikasi' : 'Kirim Broadcast Notifikasi Baru' }}
      </h2>

      <div v-if="errorMessage" class="err-banner">{{ errorMessage }}</div>

      <form class="cms-form-grid" @submit.prevent="handleSave">
        <div class="two-col">
          <div class="cms-field">
            <label>Jenis Notifikasi</label>
            <AppSelect v-model="form.notif_type" :options="NOTIFICATION_TYPES" />
          </div>
          <div class="cms-field">
            <label>Target Audiens</label>
            <AppSelect v-model="form.target_audience" :options="NOTIFICATION_AUDIENCES" />
          </div>
        </div>

        <div class="cms-field">
          <label>Judul Notifikasi</label>
          <input v-model="form.title" type="text" class="cms-input" required />
        </div>

        <div class="cms-field">
          <label>Isi Pesan</label>
          <AppSimpleEditor v-model="form.message" :rows="4" required />
        </div>

        <AppImageUpload
          v-model="form.image_url"
          label="Gambar / Media Notifikasi (Opsional)"
          size="wide"
        />

        <div class="two-col">
          <div class="cms-field">
            <label>Label Tombol Link (Opsional)</label>
            <input
              v-model="form.cta_label"
              type="text"
              class="cms-input"
              placeholder="Contoh: Klaim Promo, Lihat Detail"
            />
          </div>
          <div class="cms-field">
            <label>Halaman Tujuan (Storefront)</label>
            <input v-model="form.action_url" type="text" class="cms-input" placeholder="index.html" required />
          </div>
        </div>

        <div class="two-col">
          <div class="cms-field">
            <label>Nama Client / Brand (Opsional)</label>
            <input
              v-model="form.client_name"
              type="text"
              class="cms-input"
              placeholder="Contoh: Whiskas / Internal"
            />
          </div>
          <div class="cms-field">
            <label>Contact Person / PIC (Opsional)</label>
            <input
              v-model="form.contact_person"
              type="text"
              class="cms-input"
              placeholder="Nama PIC · 0812xxxx"
            />
          </div>
        </div>

        <div class="two-col">
          <div class="cms-field">
            <label>Tanggal Mulai Tayang (Opsional)</label>
            <input v-model="form.start_date" type="date" class="cms-input" />
          </div>
          <div class="cms-field">
            <label>Tanggal Selesai Tayang (Opsional)</label>
            <input v-model="form.end_date" type="date" class="cms-input" />
          </div>
        </div>

        <label class="check-line">
          <input v-model="form.is_published" type="checkbox" />
          <span>Publikasikan langsung ke drawer notifikasi Storefront</span>
        </label>

        <div class="modal-actions">
          <AppButton variant="secondary" @click="emit('close')">Batal</AppButton>
          <AppButton type="submit" icon="ri-send-plane-line" :is-loading="isLoading">
            Simpan Notifikasi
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
