<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { PETSPOT_DAYS, PETSPOT_TYPES, type Petspot, type PetspotType } from '@tamansatwa/shared';
import AppButton from '@/shared/components/AppButton.vue';
import StatusBadge from '@/shared/components/StatusBadge.vue';
import PetspotBrandThumb from './PetspotBrandThumb.vue';
import { getBrandCoverData, needsBrandCover } from './petspotBrandCover';

const props = defineProps<{
  spots: Petspot[];
  canWrite: boolean;
  resolveImage: (raw?: string | null) => string;
}>();

const emit = defineEmits<{
  detail: [spot: Petspot];
  edit: [spot: Petspot];
}>();

const CATEGORY_META: Record<
  PetspotType,
  { label: string; icon: string; color: string; bg: string }
> = {
  pet_shop: {
    label: 'Pet Shop',
    icon: 'ri-shopping-bag-3-fill',
    color: '#2eb872',
    bg: 'rgba(46, 184, 114, 0.18)',
  },
  klinik_hewan: {
    label: 'Klinik Hewan',
    icon: 'ri-hospital-fill',
    color: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.18)',
  },
  grooming: {
    label: 'Grooming',
    icon: 'ri-scissors-2-fill',
    color: '#f472b6',
    bg: 'rgba(244, 114, 182, 0.18)',
  },
  pet_hotel: {
    label: 'Pet Hotel',
    icon: 'ri-hotel-bed-fill',
    color: '#fbbf24',
    bg: 'rgba(251, 191, 36, 0.18)',
  },
  shelter_adopsi: {
    label: 'Shelter Adopsi',
    icon: 'ri-heart-3-fill',
    color: '#a78bfa',
    bg: 'rgba(167, 139, 250, 0.18)',
  },
  komunitas: {
    label: 'Komunitas',
    icon: 'ri-group-fill',
    color: '#2dd4bf',
    bg: 'rgba(45, 212, 191, 0.18)',
  },
};

const SHORT_DAY_LABELS: Record<string, string> = {
  senin: 'Sen',
  selasa: 'Sel',
  rabu: 'Rab',
  kamis: 'Kam',
  jumat: 'Jum',
  sabtu: 'Sab',
  minggu: 'Min',
};

const mapEl = ref<HTMLElement | null>(null);
const activeSpot = ref<Petspot | null>(null);
let mapInstance: L.Map | null = null;
let markersLayer: L.LayerGroup | null = null;

const mappableSpots = computed(() =>
  props.spots.filter(
    (s): s is Petspot & { lat: number; lng: number } =>
      typeof s.lat === 'number' &&
      Number.isFinite(s.lat) &&
      typeof s.lng === 'number' &&
      Number.isFinite(s.lng)
  )
);

const categoryCounts = computed(() =>
  PETSPOT_TYPES.map((type) => ({
    type,
    ...CATEGORY_META[type],
    count: mappableSpots.value.filter((s) => s.spot_type === type).length,
  })).filter((c) => c.count > 0)
);

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatHours(spot: Petspot): string {
  return spot.is_24_hours ? 'Buka 24 Jam' : `${spot.open_time} – ${spot.close_time}`;
}

function formatDays(spot: Petspot): string {
  const open = spot.open_days?.length ? spot.open_days : [...PETSPOT_DAYS];
  const closed = PETSPOT_DAYS.filter((d) => !open.includes(d));
  if (closed.length === 0) return 'Setiap Hari';
  return `Libur: ${closed.map((d) => SHORT_DAY_LABELS[d] ?? d).join(', ')}`;
}

function createCategoryIcon(type: PetspotType, isSelected: boolean): L.DivIcon {
  const meta = CATEGORY_META[type] ?? CATEGORY_META.pet_shop;
  return L.divIcon({
    className: 'ps-poi-marker-wrap',
    html: `<div class="ps-poi-pin ${isSelected ? 'is-active' : ''}" style="--pin-color:${meta.color};">
      <i class="${meta.icon}" aria-hidden="true"></i>
    </div>`,
    iconSize: [36, 42],
    iconAnchor: [18, 40],
    tooltipAnchor: [0, -36],
  });
}

function renderMarkers(): void {
  if (!mapInstance || !markersLayer) return;
  markersLayer.clearLayers();

  const bounds: L.LatLngExpression[] = [];
  for (const spot of mappableSpots.value) {
    const meta = CATEGORY_META[spot.spot_type] ?? CATEGORY_META.pet_shop;
    const imgUrl = props.resolveImage(spot.image_url);
    const isSelected = activeSpot.value?.id === spot.id;

    const marker = L.marker([spot.lat, spot.lng], {
      icon: createCategoryIcon(spot.spot_type, isSelected),
    });

    const brandCover = needsBrandCover(spot.image_url, spot) ? getBrandCoverData(spot) : null;
    const tooltipThumbHtml = brandCover
      ? `<div class="ps-hover-thumb ps-hover-thumb--brand" style="background:${escapeHtml(brandCover.palette.bg)};color:${escapeHtml(brandCover.palette.c1)};">${brandCover.origamiSvg}</div>`
      : imgUrl
        ? `<img class="ps-hover-thumb" src="${escapeHtml(imgUrl)}" alt="${escapeHtml(spot.name)}" />`
        : `<div class="ps-hover-thumb ps-hover-thumb--fallback"><i class="${meta.icon}"></i></div>`;

    const tooltipHtml = `
      <div class="ps-hover-card">
        ${tooltipThumbHtml}
        <div class="ps-hover-body">
          <div class="ps-hover-title">${escapeHtml(spot.name)}</div>
          <div class="ps-hover-sub">${escapeHtml(meta.label)} · ${escapeHtml(spot.city)}</div>
        </div>
      </div>
    `;

    marker.bindTooltip(tooltipHtml, {
      direction: 'top',
      opacity: 1,
      className: 'ps-leaflet-hover-tooltip',
    });

    marker.on('click', () => {
      activeSpot.value = spot;
      renderMarkers();
      mapInstance?.panTo([spot.lat, spot.lng], { animate: true });
    });

    marker.addTo(markersLayer);
    bounds.push([spot.lat, spot.lng]);
  }

  if (bounds.length > 0 && !activeSpot.value) {
    mapInstance.fitBounds(L.latLngBounds(bounds), { padding: [46, 46], maxZoom: 14 });
  }
}

onMounted(() => {
  if (!mapEl.value) return;
  mapInstance = L.map(mapEl.value, {
    center: [-6.2607, 106.8133],
    zoom: 12,
    zoomControl: true,
    attributionControl: false,
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
  }).addTo(mapInstance);

  markersLayer = L.layerGroup().addTo(mapInstance);
  renderMarkers();
});

watch(
  () => props.spots,
  () => {
    if (activeSpot.value) {
      const updated = props.spots.find((s) => s.id === activeSpot.value?.id) ?? null;
      activeSpot.value = updated;
    }
    renderMarkers();
  },
  { deep: true }
);

onBeforeUnmount(() => {
  mapInstance?.remove();
  mapInstance = null;
  markersLayer = null;
});
</script>

<template>
  <div class="ps-map-board">
    <div class="ps-map-legend">
      <div class="ps-legend-items">
        <span
          v-for="cat in categoryCounts"
          :key="cat.type"
          class="ps-legend-chip"
          :style="{ '--chip-color': cat.color, '--chip-bg': cat.bg }"
        >
          <i :class="cat.icon" aria-hidden="true"></i>
          <span>{{ cat.label }}</span>
          <strong>{{ cat.count }}</strong>
        </span>
      </div>
      <span class="ps-legend-total">
        {{ mappableSpots.length }} POI dengan koordinat peta
      </span>
    </div>

    <div class="ps-map-stage">
      <div ref="mapEl" class="ps-map-canvas"></div>

      <Transition name="ps-card-fade">
        <article v-if="activeSpot" class="ps-poi-detail-card">
          <button
            type="button"
            class="ps-poi-close"
            aria-label="Tutup detail POI"
            @click="activeSpot = null; renderMarkers()"
          >
            <i class="ri-close-line" aria-hidden="true"></i>
          </button>

          <div class="ps-poi-head">
            <PetspotBrandThumb :spot="activeSpot" :src="resolveImage(activeSpot.image_url)" size="md" />
            <div class="ps-poi-head-info">
              <div class="ps-poi-title-row">
                <h4>{{ activeSpot.name }}</h4>
                <i
                  v-if="activeSpot.is_verified"
                  class="ri-verified-badge-fill verified-icon"
                  title="Verified Partner"
                ></i>
              </div>
              <div class="ps-poi-badges">
                <span
                  class="ps-cat-pill"
                  :style="{
                    color: CATEGORY_META[activeSpot.spot_type]?.color,
                    background: CATEGORY_META[activeSpot.spot_type]?.bg,
                  }"
                >
                  <i :class="CATEGORY_META[activeSpot.spot_type]?.icon" aria-hidden="true"></i>
                  {{ CATEGORY_META[activeSpot.spot_type]?.label }}
                </span>
                <StatusBadge
                  :tone="
                    activeSpot.status === 'approved'
                      ? 'success'
                      : activeSpot.status === 'rejected' || activeSpot.status === 'suspended'
                        ? 'danger'
                        : 'warning'
                  "
                  :label="activeSpot.status"
                />
              </div>
            </div>
          </div>

          <div class="ps-poi-meta-grid">
            <div class="ps-poi-cell ps-poi-cell--wide">
              <span class="ps-poi-label">
                <i class="ri-map-pin-2-line" aria-hidden="true"></i>
                Alamat
              </span>
              <strong class="ps-poi-val">{{ activeSpot.address }}, {{ activeSpot.city }}</strong>
            </div>
            <div class="ps-poi-cell">
              <span class="ps-poi-label">
                <i class="ri-time-line" aria-hidden="true"></i>
                Operasional
              </span>
              <strong class="ps-poi-val">{{ formatHours(activeSpot) }}</strong>
              <span class="ps-poi-sub">{{ formatDays(activeSpot) }}</span>
            </div>
            <div class="ps-poi-cell">
              <span class="ps-poi-label">
                <i class="ri-user-line" aria-hidden="true"></i>
                Pemilik &amp; WA
              </span>
              <strong class="ps-poi-val">{{ activeSpot.owner_name }}</strong>
              <span class="ps-poi-sub">{{ activeSpot.whatsapp }}</span>
            </div>
          </div>

          <div class="ps-poi-actions">
            <AppButton
              variant="primary"
              icon="ri-eye-line"
              @click="emit('detail', activeSpot)"
            >
              Detail Lengkap
            </AppButton>
            <AppButton
              v-if="canWrite"
              variant="secondary"
              icon="ri-edit-line"
              @click="emit('edit', activeSpot)"
            >
              Edit
            </AppButton>
          </div>
        </article>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.ps-map-board {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ps-map-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.ps-legend-items {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ps-legend-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: var(--radius-pill);
  background: var(--chip-bg);
  color: var(--chip-color);
  font-size: 11.5px;
  font-weight: 500;
}

.ps-legend-chip strong {
  font-weight: 700;
}

.ps-legend-total {
  font-size: 11.5px;
  color: var(--text-muted);
}

.ps-map-stage {
  position: relative;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--border-default);
  background: var(--bg-canvas);
}

.ps-map-canvas {
  width: 100%;
  height: clamp(380px, 56vh, 500px);
  z-index: 1;
}

.ps-poi-detail-card {
  position: absolute;
  right: 16px;
  top: 50%;
  transform: translateY(-50%);
  z-index: 500;
  width: min(395px, calc(100% - 32px));
  max-height: calc(100% - 32px);
  overflow-y: auto;
  background: var(--bg-canvas);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  padding: 16px;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.65);
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.ps-poi-close {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 1px solid var(--border-default);
  background: var(--surface-elevated);
  color: var(--text-secondary);
  display: grid;
  place-items: center;
  cursor: pointer;
}

.ps-poi-close:hover {
  color: var(--text-primary);
}

.ps-poi-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-right: 28px;
}

.ps-poi-head-info {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.ps-poi-title-row {
  display: flex;
  align-items: flex-start;
  gap: 6px;
}

.ps-poi-title-row h4 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.35;
  color: var(--text-primary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.verified-icon {
  color: var(--accent-bright);
  font-size: 14px;
  flex-shrink: 0;
}

.ps-poi-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.ps-cat-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: var(--radius-pill);
  font-size: 11px;
  font-weight: 600;
}

.ps-poi-meta-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 12px;
  padding: 12px;
  border-radius: var(--radius-sm);
  background: var(--surface);
  border: 1px solid var(--border-subtle);
}

.ps-poi-cell {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.ps-poi-cell--wide {
  grid-column: 1 / -1;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--border-subtle);
}

.ps-poi-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 10.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-muted);
}

.ps-poi-label i {
  font-size: 12px;
  color: var(--accent-bright);
}

.ps-poi-val {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.4;
  word-break: break-word;
}

.ps-poi-sub {
  font-size: 11.5px;
  color: var(--text-secondary);
  line-height: 1.35;
}

.ps-poi-actions {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px;
}

.ps-poi-actions :deep(.app-btn) {
  justify-content: center;
}

.ps-card-fade-enter-active,
.ps-card-fade-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.ps-card-fade-enter-from,
.ps-card-fade-leave-to {
  opacity: 0;
  transform: translate(10px, -50%);
}
</style>

<style>
.ps-poi-marker-wrap {
  background: transparent;
  border: none;
}

.ps-poi-pin {
  width: 34px;
  height: 34px;
  border-radius: 50% 50% 50% 0;
  transform: rotate(-45deg);
  background: var(--pin-color, #2eb872);
  border: 1.5px solid #ffffff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
  display: grid;
  place-items: center;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.ps-poi-pin i {
  transform: rotate(45deg);
  color: #ffffff;
  font-size: 16px;
  line-height: 1;
}

.ps-poi-pin.is-active {
  transform: rotate(-45deg) scale(1.18);
  box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.25), 0 8px 18px rgba(0, 0, 0, 0.6);
}

.ps-leaflet-hover-tooltip {
  background: #181c22;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 10px;
  padding: 6px;
  box-shadow: 0 12px 26px rgba(0, 0, 0, 0.55);
  color: #f3f6f8;
}

.ps-leaflet-hover-tooltip::before {
  border-top-color: #181c22;
}

.ps-hover-card {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 220px;
}

.ps-hover-thumb {
  width: 38px;
  height: 38px;
  border-radius: 8px;
  object-fit: cover;
  flex-shrink: 0;
  background: #232830;
}

.ps-hover-thumb--fallback {
  display: grid;
  place-items: center;
  color: #9aa4b2;
  font-size: 16px;
}

.ps-hover-thumb--brand {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 6px;
}

.ps-hover-thumb--brand :deep(svg) {
  width: 100%;
  height: 100%;
  display: block;
}

.ps-hover-body {
  min-width: 0;
}

.ps-hover-title {
  font-size: 12px;
  font-weight: 600;
  color: #f8fafc;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ps-hover-sub {
  font-size: 10.5px;
  color: #94a3b8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
