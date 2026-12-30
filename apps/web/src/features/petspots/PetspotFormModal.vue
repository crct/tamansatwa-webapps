<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import {
  CreatePetspotRequestSchema,
  PETSPOT_ANIMAL_TYPES,
  PETSPOT_DAYS,
  PETSPOT_STATUSES,
  PETSPOT_TYPES,
  type CreatePetspotRequest,
  type Petspot,
  type PetspotStatus,
  type PetspotType
} from '@tamansatwa/shared';
import AppButton from '@/shared/components/AppButton.vue';
import AppSimpleEditor from '@/shared/components/AppSimpleEditor.vue';
import AppImageUpload from '@/shared/components/AppImageUpload.vue';
import AppMapPicker from '@/shared/components/AppMapPicker.vue';
import AppSelect from '@/shared/components/AppSelect.vue';

const props = defineProps<{
  isOpen: boolean;
  editingItem: Petspot | null;
  isLoading: boolean;
  errorMessage: string;
}>();

const emit = defineEmits<{
  close: [];
  submit: [payload: CreatePetspotRequest];
  validationError: [message: string];
}>();

const form = reactive({
  spot_type: 'klinik_hewan' as PetspotType,
  name: '',
  owner_name: '',
  whatsapp: '',
  email: '',
  city: 'Depok',
  address: '',
  lat: null as number | null,
  lng: null as number | null,
  open_time: '08:00',
  close_time: '21:00',
  is_24_hours: false,
  open_days: [...PETSPOT_DAYS] as string[],
  animal_types: ['kucing', 'anjing'] as string[],
  description: '',
  image_url: 'images/petspot/petspot-1.jpg',
  is_verified: true,
  status: 'approved' as PetspotStatus
});

watch(
  () => props.editingItem,
  (item) => {
    if (item) {
      Object.assign(form, {
        spot_type: item.spot_type,
        name: item.name,
        owner_name: item.owner_name,
        whatsapp: item.whatsapp,
        email: item.email ?? '',
        city: item.city,
        address: item.address,
        lat: item.lat ?? null,
        lng: item.lng ?? null,
        open_time: item.open_time,
        close_time: item.close_time,
        is_24_hours: Boolean(item.is_24_hours),
        open_days: item.open_days?.length ? [...item.open_days] : [...PETSPOT_DAYS],
        animal_types: [...item.animal_types],
        description: item.description,
        image_url: item.image_url,
        is_verified: item.is_verified,
        status: item.status
      });
    } else {
      Object.assign(form, {
        spot_type: 'klinik_hewan',
        name: '',
        owner_name: '',
        whatsapp: '',
        email: '',
        city: 'Depok',
        address: '',
        lat: null,
        lng: null,
        open_time: '08:00',
        close_time: '21:00',
        is_24_hours: false,
        open_days: [...PETSPOT_DAYS],
        animal_types: ['kucing', 'anjing'],
        description: '',
        image_url: 'images/petspot/petspot-1.jpg',
        is_verified: true,
        status: 'approved'
      });
    }
  },
  { immediate: true }
);

const DAY_LABELS: Record<string, string> = {
  senin: 'Senin',
  selasa: 'Selasa',
  rabu: 'Rabu',
  kamis: 'Kamis',
  jumat: 'Jumat',
  sabtu: 'Sabtu',
  minggu: 'Minggu'
};

function toggleDay(day: string): void {
  const idx = form.open_days.indexOf(day);
  if (idx >= 0) {
    if (form.open_days.length > 1) {
      form.open_days.splice(idx, 1);
    }
  } else {
    form.open_days.push(day);
  }
}

function setDayPreset(days: readonly string[]): void {
  form.open_days = [...days];
}

const closedDaysText = computed(() => {
  const closed = PETSPOT_DAYS.filter((d) => !form.open_days.includes(d));
  if (closed.length === 0) return 'Buka setiap hari (tanpa hari libur)';
  return `Libur: ${closed.map((d) => DAY_LABELS[d] ?? d).join(', ')}`;
});

watch(
  () => form.is_24_hours,
  (is24) => {
    if (is24) {
      form.open_time = '00:00';
      form.close_time = '23:59';
    }
  }
);

function toggleAnimal(animal: string): void {
  const idx = form.animal_types.indexOf(animal);
  if (idx >= 0) {
    form.animal_types.splice(idx, 1);
  } else {
    form.animal_types.push(animal);
  }
}

function handleSelectPlace(place: { address: string; city: string }): void {
  if (!form.address.trim() && place.address) {
    form.address = place.address;
  }
  if (place.city && (!form.city.trim() || form.city === 'Depok')) {
    form.city = place.city;
  }
}

function handleSave(): void {
  const parsed = CreatePetspotRequestSchema.safeParse({
    ...form,
    email: form.email.trim() || null
  });
  if (!parsed.success) {
    emit('validationError', parsed.error.issues[0]?.message ?? 'Input Pet Spot tidak valid.');
    return;
  }
  emit('submit', parsed.data);
}
</script>

<template>
  <div v-if="isOpen" class="cms-modal-backdrop" @click.self="emit('close')">
    <div class="cms-modal-panel modal-wide">
      <h2 class="modal-title">
        {{ editingItem ? 'Edit & Review Pet Spot' : 'Tambah Pet Spot Baru' }}
      </h2>

      <div v-if="errorMessage" class="err-banner">{{ errorMessage }}</div>

      <form class="cms-form-grid" @submit.prevent="handleSave">
        <div class="two-col">
          <div class="cms-field">
            <label>Jenis Pet Spot</label>
            <AppSelect v-model="form.spot_type" :options="PETSPOT_TYPES" />
          </div>
          <div class="cms-field">
            <label>Status Moderasi</label>
            <AppSelect v-model="form.status" :options="PETSPOT_STATUSES" />
          </div>
        </div>

        <div class="two-col">
          <div class="cms-field">
            <label>Nama Bisnis / Pet Spot</label>
            <input v-model="form.name" type="text" class="cms-input" required />
          </div>
          <div class="cms-field">
            <label>Nama Pemilik / PIC</label>
            <input v-model="form.owner_name" type="text" class="cms-input" required />
          </div>
        </div>

        <div class="two-col">
          <div class="cms-field">
            <label>WhatsApp</label>
            <input v-model="form.whatsapp" type="text" class="cms-input" required />
          </div>
          <div class="cms-field">
            <label>Email (Opsional)</label>
            <input v-model="form.email" type="email" class="cms-input" />
          </div>
        </div>

        <div class="two-col">
          <div class="cms-field">
            <label>Kota</label>
            <input v-model="form.city" type="text" class="cms-input" required />
          </div>
          <div class="cms-field">
            <div class="hours-head">
              <label>Jam Operasional</label>
              <label class="check-line check-line--compact">
                <input v-model="form.is_24_hours" type="checkbox" />
                <span>Buka 24 Jam</span>
              </label>
            </div>
            <div class="two-col">
              <input
                v-model="form.open_time"
                type="time"
                class="cms-input"
                :disabled="form.is_24_hours"
                required
              />
              <input
                v-model="form.close_time"
                type="time"
                class="cms-input"
                :disabled="form.is_24_hours"
                required
              />
            </div>
          </div>
        </div>

        <div class="cms-field">
          <div class="hours-head">
            <label>Hari Buka &amp; Libur</label>
            <div class="day-presets">
              <button type="button" class="preset-link" @click="setDayPreset(PETSPOT_DAYS)">
                Setiap Hari
              </button>
              <button
                type="button"
                class="preset-link"
                @click="setDayPreset(['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'])"
              >
                Sen–Sab
              </button>
              <button
                type="button"
                class="preset-link"
                @click="setDayPreset(['senin', 'selasa', 'rabu', 'kamis', 'jumat'])"
              >
                Sen–Jum
              </button>
            </div>
          </div>
          <div class="chip-row">
            <button
              v-for="day in PETSPOT_DAYS"
              :key="day"
              type="button"
              class="chip-btn"
              :class="{ 'is-selected': form.open_days.includes(day) }"
              @click="toggleDay(day)"
            >
              {{ DAY_LABELS[day] ?? day }}
            </button>
          </div>
          <span class="days-hint">{{ closedDaysText }}</span>
        </div>

        <div class="cms-field">
          <label>Alamat Lengkap</label>
          <input v-model="form.address" type="text" class="cms-input" required />
        </div>

        <AppMapPicker
          v-model:lat="form.lat"
          v-model:lng="form.lng"
          :search-hint="form.address || form.city"
          @select-place="handleSelectPlace"
        />

        <div class="cms-field">
          <label>Jenis Hewan Dilayani</label>
          <div class="chip-row">
            <button
              v-for="animal in PETSPOT_ANIMAL_TYPES"
              :key="animal"
              type="button"
              class="chip-btn"
              :class="{ 'is-selected': form.animal_types.includes(animal) }"
              @click="toggleAnimal(animal)"
            >
              {{ animal }}
            </button>
          </div>
        </div>

        <AppImageUpload v-model="form.image_url" label="Foto / Cover Pet Spot" />

        <div class="cms-field">
          <label>Deskripsi Layanan</label>
          <AppSimpleEditor v-model="form.description" :rows="4" required />
        </div>

        <label class="check-line">
          <input v-model="form.is_verified" type="checkbox" />
          <span>Tampilkan badge Verified Partner di Storefront</span>
        </label>

        <div class="modal-actions">
          <AppButton variant="secondary" @click="emit('close')">Batal</AppButton>
          <AppButton type="submit" icon="ri-save-line" :is-loading="isLoading">
            Simpan Pet Spot
          </AppButton>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.modal-wide {
  max-width: 680px;
  max-height: 90vh;
  overflow-y: auto;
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

.chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.chip-btn {
  padding: 5px 11px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-default);
  background: var(--surface-elevated);
  color: var(--text-secondary);
  font-size: 11.5px;
  cursor: pointer;
  text-transform: capitalize;
}

.chip-btn.is-selected {
  background: var(--accent-soft);
  border-color: var(--accent-border);
  color: var(--accent-bright);
  font-weight: 600;
}

.check-line {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--text-primary);
  cursor: pointer;
}

.check-line--compact {
  font-size: 11.5px;
  color: var(--accent-bright);
  font-weight: 500;
}

.hours-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.day-presets {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.preset-link {
  border: none;
  background: transparent;
  padding: 0;
  color: var(--accent-bright);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.preset-link:hover {
  text-decoration: underline;
}

.days-hint {
  font-size: 11px;
  color: var(--text-secondary);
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
