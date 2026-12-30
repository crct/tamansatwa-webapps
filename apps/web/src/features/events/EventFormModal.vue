<script setup lang="ts">
import { reactive, watch } from 'vue';
import {
  CreateEventRequestSchema,
  EVENT_CATEGORIES,
  EVENT_STATUSES,
  type CreateEventRequest,
  type EventCategory,
  type EventItem,
  type EventStatus
} from '@tamansatwa/shared';
import AppButton from '@/shared/components/AppButton.vue';
import AppImageUpload from '@/shared/components/AppImageUpload.vue';
import AppSelect from '@/shared/components/AppSelect.vue';
import AppSimpleEditor from '@/shared/components/AppSimpleEditor.vue';

const props = defineProps<{
  isOpen: boolean;
  editingItem: EventItem | null;
  isLoading: boolean;
  errorMessage: string;
}>();

const emit = defineEmits<{
  close: [];
  submit: [payload: CreateEventRequest];
  validationError: [message: string];
}>();

const form = reactive({
  category: 'expo' as EventCategory,
  title: '',
  organizer: 'TAMANSATWA Official',
  city: 'Jakarta',
  venue_address: '',
  start_date: '2026-08-15',
  end_date: '2026-08-17',
  ticket_price: 50000,
  quota: 500,
  registered_count: 0,
  banner_url: 'images/banner-kategori-1.jpg',
  cta_url: '',
  description: '',
  is_featured: true,
  status: 'published' as EventStatus,
  client_name: '',
  contact_person: ''
});

watch(
  () => props.editingItem,
  (item) => {
    if (item) {
      Object.assign(form, {
        category: item.category,
        title: item.title,
        organizer: item.organizer,
        city: item.city,
        venue_address: item.venue_address,
        start_date: item.start_date,
        end_date: item.end_date,
        ticket_price: item.ticket_price,
        quota: item.quota,
        registered_count: item.registered_count,
        banner_url: item.banner_url,
        cta_url: item.cta_url ?? '',
        description: item.description,
        is_featured: item.is_featured,
        status: item.status,
        client_name: item.client_name ?? '',
        contact_person: item.contact_person ?? ''
      });
    } else {
      Object.assign(form, {
        category: 'expo',
        title: '',
        organizer: 'TAMANSATWA Official',
        city: 'Jakarta',
        venue_address: '',
        start_date: '2026-08-15',
        end_date: '2026-08-17',
        ticket_price: 50000,
        quota: 500,
        registered_count: 0,
        banner_url: 'images/banner-kategori-1.jpg',
        cta_url: '',
        description: '',
        is_featured: true,
        status: 'published',
        client_name: '',
        contact_person: ''
      });
    }
  },
  { immediate: true }
);

function handleSave(): void {
  const parsed = CreateEventRequestSchema.safeParse({
    ...form,
    cta_url: form.cta_url.trim() || null,
    client_name: form.client_name.trim() || null,
    contact_person: form.contact_person.trim() || null
  });
  if (!parsed.success) {
    emit('validationError', parsed.error.issues[0]?.message ?? 'Input Event tidak valid.');
    return;
  }
  emit('submit', parsed.data);
}
</script>

<template>
  <div v-if="isOpen" class="cms-modal-backdrop" @click.self="emit('close')">
    <div class="cms-modal-panel modal-wide">
      <h2 class="modal-title">
        {{ editingItem ? 'Edit Event & Expo Satwa' : 'Buat Event Satwa Baru' }}
      </h2>

      <div v-if="errorMessage" class="err-banner">{{ errorMessage }}</div>

      <form class="cms-form-grid" @submit.prevent="handleSave">
        <div class="cms-field">
          <label>Judul Event</label>
          <input v-model="form.title" type="text" class="cms-input" required />
        </div>

        <div class="two-col">
          <div class="cms-field">
            <label>Kategori Event</label>
            <AppSelect v-model="form.category" :options="EVENT_CATEGORIES" />
          </div>
          <div class="cms-field">
            <label>Status Publikasi</label>
            <AppSelect v-model="form.status" :options="EVENT_STATUSES" />
          </div>
        </div>

        <div class="two-col">
          <div class="cms-field">
            <label>Penyelenggara</label>
            <input v-model="form.organizer" type="text" class="cms-input" required />
          </div>
          <div class="cms-field">
            <label>Kota</label>
            <input v-model="form.city" type="text" class="cms-input" required />
          </div>
        </div>

        <div class="cms-field">
          <label>Lokasi Venue Lengkap</label>
          <input v-model="form.venue_address" type="text" class="cms-input" required />
        </div>

        <div class="two-col">
          <div class="cms-field">
            <label>Tanggal Mulai</label>
            <input v-model="form.start_date" type="date" class="cms-input" required />
          </div>
          <div class="cms-field">
            <label>Tanggal Selesai</label>
            <input v-model="form.end_date" type="date" class="cms-input" required />
          </div>
        </div>

        <div class="three-col">
          <div class="cms-field">
            <label>Harga Tiket (Rp, 0 = Gratis)</label>
            <input v-model.number="form.ticket_price" type="number" min="0" class="cms-input" required />
          </div>
          <div class="cms-field">
            <label>Kuota Peserta</label>
            <input v-model.number="form.quota" type="number" min="0" class="cms-input" required />
          </div>
          <div class="cms-field">
            <label>Terdaftar</label>
            <input v-model.number="form.registered_count" type="number" min="0" class="cms-input" required />
          </div>
        </div>

        <AppImageUpload v-model="form.banner_url" label="Banner Event" size="wide" />
        <div class="cms-field">
          <label>Link Tiket / Pendaftaran (Opsional)</label>
          <input v-model="form.cta_url" type="text" class="cms-input" placeholder="https://..." />
        </div>

        <div class="two-col">
          <div class="cms-field">
            <label>Nama Client / Sponsor (Opsional)</label>
            <input
              v-model="form.client_name"
              type="text"
              class="cms-input"
              placeholder="Contoh: Pedigree / Komunitas"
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

        <div class="cms-field">
          <label>Deskripsi Event</label>
          <AppSimpleEditor
            v-model="form.description"
            placeholder="Tulis detail acara, jadwal, dan informasi penting..."
            :rows="5"
            required
          />
        </div>

        <label class="check-line">
          <input v-model="form.is_featured" type="checkbox" />
          <span>Tampilkan di Banner Unggulan halaman `event.html`</span>
        </label>

        <div class="modal-actions">
          <AppButton variant="secondary" @click="emit('close')">Batal</AppButton>
          <AppButton type="submit" icon="ri-save-line" :is-loading="isLoading">
            Simpan Event
          </AppButton>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.modal-wide {
  max-width: 600px;
}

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

.three-col {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.check-line {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--text-primary);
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
