<script setup lang="ts">
import { reactive, ref, watch } from 'vue';
import {
  BANNER_DURATIONS,
  CreateBannerRequestSchema,
  POPUP_BANNER_PRESETS,
  POPUP_FREQUENCIES,
  type BannerDurationDays,
  type BannerPlacement,
  type CreateBannerRequest,
  type PopupBannerPresetKey,
  type PopupFrequency,
  type PromoBanner
} from '@tamansatwa/shared';
import AppButton from '@/shared/components/AppButton.vue';
import AppSimpleEditor from '@/shared/components/AppSimpleEditor.vue';
import AppImageUpload from '@/shared/components/AppImageUpload.vue';
import AppSelect from '@/shared/components/AppSelect.vue';
import PopupBannerPreviewModal from './PopupBannerPreviewModal.vue';

const props = defineProps<{
  isOpen: boolean;
  editingItem: PromoBanner | null;
  isLoading: boolean;
  errorMessage: string;
}>();

const emit = defineEmits<{
  close: [];
  submit: [payload: CreateBannerRequest];
  validationError: [message: string];
}>();

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysIsoDate(baseDate: string, days: number): string {
  if (!baseDate) return '';
  const dt = new Date(`${baseDate}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return '';
  dt.setDate(dt.getDate() + days);
  return dt.toISOString().slice(0, 10);
}

const placementOptions = [
  { value: 'hero_home', label: 'Hero Home' },
  { value: 'mid_home', label: 'Mid Home' },
  { value: 'footer_home', label: 'Banner Footer (Home)' },
  { value: 'toko_promo', label: 'Toko Promo' },
  { value: 'event_slider', label: 'Event Slider' },
  { value: 'popup', label: 'Popup (Transparan Home)' }
];

const selectedPopupPreset = ref<PopupBannerPresetKey>('cat_food');
const isPreviewOpen = ref(false);

function detectPopupPresetKey(ctaUrl?: string, imageUrl?: string): PopupBannerPresetKey {
  const url = String(ctaUrl || '').toLowerCase();
  const img = String(imageUrl || '').toLowerCase();
  if (url.includes('makanan-anjing') || img.includes('makanan-anjing') || img.includes('popup-dog')) return 'dog_food';
  if (url.includes('daftar-petspot') || img.includes('petspot')) return 'petspot_register';
  return 'cat_food';
}

function applyPopupPreset(key: PopupBannerPresetKey): void {
  selectedPopupPreset.value = key;
  const preset = POPUP_BANNER_PRESETS.find((p) => p.key === key);
  if (!preset) return;
  form.title = preset.title;
  form.subtitle = preset.subtitle;
  form.image_url = preset.image_url;
  form.cta_label = preset.cta_label;
  form.cta_url = preset.cta_url;
  if (!form.client_name) {
    form.client_name = 'TAMANSATWA OFC';
  }
}

function handlePlacementChange(val: string | number): void {
  if (val === 'popup' && !props.editingItem) {
    if (form.image_url === 'images/big-banner-1.jpg') {
      form.image_url = '';
    }
    if (!form.client_name) {
      form.client_name = 'TAMANSATWA OFC';
    }
  }
}

const form = reactive({
  placement: 'hero_home' as BannerPlacement,
  title: '',
  subtitle: '',
  image_url: 'images/big-banner-1.jpg',
  cta_label: 'Lihat Promo',
  cta_url: 'toko.html',
  sort_order: 1,
  duration_days: 7 as BannerDurationDays,
  start_date: todayIsoDate(),
  end_date: addDaysIsoDate(todayIsoDate(), 7),
  is_active: true,
  popup_frequencies: ['every_visit'] as PopupFrequency[],
  client_name: '',
  contact_person: ''
});

watch(
  () => props.editingItem,
  (item) => {
    if (item) {
      const dur = (BANNER_DURATIONS.includes(item.duration_days as BannerDurationDays)
        ? item.duration_days
        : 7) as BannerDurationDays;
      selectedPopupPreset.value = item.placement === 'popup'
        ? detectPopupPresetKey(item.cta_url, item.image_url)
        : 'cat_food';
      Object.assign(form, {
        placement: item.placement,
        title: item.title,
        subtitle: item.subtitle,
        image_url: item.image_url,
        cta_label: item.cta_label,
        cta_url: item.cta_url,
        sort_order: item.sort_order,
        duration_days: dur,
        start_date: item.start_date ?? '',
        end_date: item.end_date ?? '',
        is_active: item.is_active,
        popup_frequencies: item.popup_frequencies && item.popup_frequencies.length ? [...item.popup_frequencies] : ['every_visit'],
        client_name: item.client_name ?? '',
        contact_person: item.contact_person ?? ''
      });
    } else {
      const today = todayIsoDate();
      selectedPopupPreset.value = 'cat_food';
      Object.assign(form, {
        placement: 'hero_home',
        title: '',
        subtitle: '',
        image_url: 'images/big-banner-1.jpg',
        cta_label: 'Lihat Promo',
        cta_url: 'toko.html',
        sort_order: 1,
        duration_days: 7 as BannerDurationDays,
        start_date: today,
        end_date: addDaysIsoDate(today, 7),
        is_active: true,
        popup_frequencies: ['every_visit'] as PopupFrequency[],
        client_name: '',
        contact_person: ''
      });
    }
  },
  { immediate: true }
);

function togglePopupFrequency(val: PopupFrequency): void {
  if (val === 'every_visit') {
    form.popup_frequencies = ['every_visit'];
    return;
  }
  const current = form.popup_frequencies.filter((f) => f !== 'every_visit');
  const idx = current.indexOf(val);
  if (idx >= 0) {
    current.splice(idx, 1);
  } else {
    current.push(val);
  }
  form.popup_frequencies = current.length ? current : ['every_visit'];
}

function selectDuration(days: BannerDurationDays): void {
  form.duration_days = days;
  if (form.start_date) {
    form.end_date = addDaysIsoDate(form.start_date, days);
  }
}

function handleStartDateChange(): void {
  if (form.start_date) {
    form.end_date = addDaysIsoDate(form.start_date, form.duration_days);
  }
}

function handleSave(): void {
  const isPopup = form.placement === 'popup';
  const parsed = CreateBannerRequestSchema.safeParse({
    ...form,
    subtitle: isPopup ? (form.subtitle.trim() || form.title.trim() || 'Promo Spesial TAMANSATWA') : form.subtitle,
    cta_label: isPopup ? (form.cta_label.trim() || 'Belanja Sekarang!') : form.cta_label,
    sort_order: isPopup ? 1 : form.sort_order,
    start_date: form.start_date.trim() || null,
    end_date: form.end_date.trim() || null,
    client_name: form.client_name.trim() || null,
    contact_person: form.contact_person.trim() || null
  });
  if (!parsed.success) {
    emit('validationError', parsed.error.issues[0]?.message ?? 'Input banner tidak valid.');
    return;
  }
  emit('submit', parsed.data);
}
</script>

<template>
  <div v-if="isOpen" class="cms-modal-backdrop" @click.self="emit('close')">
    <div class="cms-modal-panel">
      <h2 class="modal-title">
        {{ editingItem ? 'Edit Banner Promo' : 'Tambah Banner Promo Baru' }}
      </h2>

      <div v-if="errorMessage" class="err-banner">{{ errorMessage }}</div>

      <form class="cms-form-grid" @submit.prevent="handleSave">
        <div class="two-col">
          <div class="cms-field">
            <label>Penempatan Banner</label>
            <AppSelect
              v-model="form.placement"
              :options="placementOptions"
              @change="handlePlacementChange"
            />
          </div>
          <div v-if="form.placement !== 'popup'" class="cms-field">
            <label>Urutan Slide</label>
            <input v-model.number="form.sort_order" type="number" min="0" class="cms-input" required />
          </div>
        </div>

        <AppImageUpload
          v-if="form.placement === 'popup'"
          v-model="form.image_url"
          label="Media Popup (PNG Transparan / Video MP4 Latar Hitam)"
          size="wide"
          :use-custom-preview="true"
          @preview="isPreviewOpen = true"
        />

        <div class="cms-field">
          <label>Durasi Tayang</label>
          <div class="duration-chips">
            <button
              v-for="days in BANNER_DURATIONS"
              :key="days"
              type="button"
              class="duration-chip"
              :class="{ 'is-selected': form.duration_days === days }"
              @click="selectDuration(days)"
            >
              {{ days }} Hari
            </button>
          </div>
        </div>

        <div class="two-col">
          <div class="cms-field">
            <label>Tanggal Mulai Tayang</label>
            <input
              v-model="form.start_date"
              type="date"
              class="cms-input"
              @change="handleStartDateChange"
            />
          </div>
          <div class="cms-field">
            <label>Tanggal Selesai Tayang</label>
            <input v-model="form.end_date" type="date" class="cms-input" />
          </div>
        </div>

        <div class="cms-field">
          <label>Judul Promo</label>
          <input v-model="form.title" type="text" class="cms-input" required placeholder="Contoh: Promo Spesial Anabul 50%" />
        </div>

        <div v-if="form.placement !== 'popup'" class="cms-field">
          <label>Deskripsi Singkat</label>
          <AppSimpleEditor v-model="form.subtitle" :rows="3" required />
        </div>

        <AppImageUpload v-if="form.placement !== 'popup'" v-model="form.image_url" label="Gambar Banner" size="wide" />

        <div :class="form.placement === 'popup' ? 'cms-field' : 'two-col'">
          <div v-if="form.placement !== 'popup'" class="cms-field">
            <label>Label Tombol CTA</label>
            <input v-model="form.cta_label" type="text" class="cms-input" required />
          </div>
          <div class="cms-field">
            <label>Link Tujuan (Saat Popup / Banner Diklik)</label>
            <input v-model="form.cta_url" type="text" class="cms-input" required placeholder="Contoh: toko.html?sub=makanan-anjing" />
          </div>
        </div>

        <div class="two-col">
          <div class="cms-field">
            <label>Nama Client / Brand (Opsional)</label>
            <input
              v-model="form.client_name"
              type="text"
              class="cms-input"
              placeholder="Contoh: Royal Canin / Internal"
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

        <div v-if="form.placement === 'popup'" class="cms-field">
          <label>Flow Tayang Popup (Bisa pilih lebih dari satu)</label>
          <div class="popup-freq-list">
            <button
              v-for="opt in POPUP_FREQUENCIES"
              :key="opt.value"
              type="button"
              class="popup-freq-item"
              :class="{ 'is-selected': form.popup_frequencies.includes(opt.value) }"
              @click="togglePopupFrequency(opt.value)"
            >
              <span class="popup-freq-radio" aria-hidden="true">
                <span class="popup-freq-dot"></span>
              </span>
              <span class="popup-freq-text">
                <strong>{{ opt.label }}</strong>
                <small>{{ opt.desc }}</small>
              </span>
            </button>
          </div>
        </div>

        <div class="cms-field">
          <label>Status Tayang</label>
          <div class="duration-chips">
            <button
              type="button"
              class="duration-chip"
              :class="{ 'is-selected': form.is_active }"
              @click="form.is_active = true"
            >
              Aktif (Tampil di Storefront)
            </button>
            <button
              type="button"
              class="duration-chip"
              :class="{ 'is-selected': !form.is_active }"
              @click="form.is_active = false"
            >
              Draft (Tidak Tampil)
            </button>
          </div>
        </div>

        <div class="modal-actions">
          <AppButton variant="secondary" @click="emit('close')">Batal</AppButton>
          <AppButton type="submit" icon="ri-save-line" :is-loading="isLoading">
            Simpan Banner
          </AppButton>
        </div>
      </form>
    </div>

    <PopupBannerPreviewModal
      :is-open="isPreviewOpen"
      :title="form.title"
      :subtitle="form.subtitle"
      :image-url="form.image_url"
      :cta-label="form.cta_label"
      :cta-url="form.cta_url"
      :preset-key="selectedPopupPreset"
      @close="isPreviewOpen = false"
    />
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

.duration-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.duration-chip {
  padding: 6px 14px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-default);
  background: var(--surface-elevated);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

.duration-chip:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.duration-chip.is-selected {
  background: var(--accent-soft);
  border-color: var(--accent-border);
  color: var(--accent-bright);
  font-weight: 600;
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

.popup-preset-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.popup-preset-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.popup-preview-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 999px;
  border: 1px solid var(--accent-border);
  background: var(--accent-soft);
  color: var(--accent-bright);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.popup-freq-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.popup-freq-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--bg-soft);
  color: var(--text);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.16s ease, background 0.16s ease;
}

.popup-freq-item.is-selected {
  border-color: var(--accent-border);
  background: var(--accent-soft);
}

.popup-freq-radio {
  flex: none;
  margin-top: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 1.5px solid var(--text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.popup-freq-item.is-selected .popup-freq-radio {
  border-color: var(--accent);
}

.popup-freq-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: transparent;
}

.popup-freq-item.is-selected .popup-freq-dot {
  background: var(--accent);
}

.popup-freq-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.popup-freq-text strong {
  font-size: 12px;
  line-height: 1.2;
}

.popup-freq-text small {
  font-size: 11px;
  line-height: 1.25;
  color: var(--text-muted);
}

.popup-preset-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 10px 8px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--bg-soft);
  color: var(--text);
  text-align: center;
  cursor: pointer;
  transition: border-color 0.16s ease, background 0.16s ease;
}

.popup-preset-card.is-selected {
  border-color: var(--accent-border);
  background: var(--accent-soft);
}

.popup-preset-thumb {
  width: 54px;
  height: 54px;
  border-radius: 10px;
  object-fit: cover;
  background: #ffffff;
}

.popup-preset-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.popup-preset-meta strong {
  font-size: 11px;
  line-height: 1.2;
}

.popup-preset-meta span {
  font-size: 10px;
  color: var(--text-muted);
}

.popup-ux-banner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 12px;
  background: rgba(46, 184, 114, 0.1);
  border: 1px solid rgba(46, 184, 114, 0.28);
}

.popup-ux-banner > i {
  font-size: 20px;
  color: #4ade80;
  flex-shrink: 0;
}

.popup-ux-banner > div {
  flex: 1;
  min-width: 0;
}

.popup-ux-banner strong {
  display: block;
  font-size: 12.5px;
  color: #f8fafc;
  margin-bottom: 2px;
}

.popup-ux-banner p {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--text-secondary);
}
</style>
