<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    name?: string;
    street?: string;
    city?: string;
    county?: string;
    state?: string;
  };
}

const DEFAULT_LAT = -6.402484;
const DEFAULT_LNG = 106.794243;

const props = defineProps<{
  lat: number | null;
  lng: number | null;
  searchHint?: string;
}>();

const emit = defineEmits<{
  'update:lat': [value: number | null];
  'update:lng': [value: number | null];
  selectPlace: [place: { address: string; city: string }];
}>();

const mapContainerRef = ref<HTMLElement | null>(null);
const searchQuery = ref('');
const searchResults = ref<Array<{ label: string; city: string; lat: number; lng: number }>>([]);
const isSearching = ref(false);
const isLocating = ref(false);
const geoError = ref('');
const geoInfo = ref('');

let map: L.Map | null = null;
let marker: L.Marker | null = null;
let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;
let lastPickedLabel = '';

function createPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'cms-map-pin-icon',
    html: '<span class="cms-map-pin-dot"><i class="ri-map-pin-2-fill"></i></span>',
    iconSize: [34, 34],
    iconAnchor: [17, 32]
  });
}

function roundCoord(val: number): number {
  return Math.round(val * 1_000_000) / 1_000_000;
}

function setMarkerPosition(lat: number, lng: number, pan = true): void {
  const cleanLat = roundCoord(lat);
  const cleanLng = roundCoord(lng);

  emit('update:lat', cleanLat);
  emit('update:lng', cleanLng);

  if (!map) return;

  if (!marker) {
    marker = L.marker([cleanLat, cleanLng], {
      draggable: true,
      icon: createPinIcon()
    }).addTo(map);

    marker.on('dragend', () => {
      if (!marker) return;
      const pos = marker.getLatLng();
      emit('update:lat', roundCoord(pos.lat));
      emit('update:lng', roundCoord(pos.lng));
    });
  } else {
    marker.setLatLng([cleanLat, cleanLng]);
  }

  if (pan) {
    map.setView([cleanLat, cleanLng], Math.max(map.getZoom(), 15), { animate: true });
  }
}

function clearMarker(): void {
  emit('update:lat', null);
  emit('update:lng', null);
  if (marker && map) {
    map.removeLayer(marker);
    marker = null;
  }
}

async function handleSearch(autoTrigger = false): Promise<void> {
  const q = (autoTrigger ? searchQuery.value : (searchQuery.value || props.searchHint || '')).trim();
  if (!q || (autoTrigger && q.length < 3)) {
    if (autoTrigger) searchResults.value = [];
    return;
  }

  isSearching.value = true;
  geoError.value = '';
  try {
    let found: Array<{ label: string; city: string; lat: number; lng: number }> = [];

    // 1) Try Photon geocoder (fast autocomplete)
    try {
      const res = await fetch(
        `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6&lat=-6.2&lon=106.8`
      );
      if (res.ok) {
        const data = (await res.json()) as { features?: PhotonFeature[] };
        const features = Array.isArray(data.features) ? data.features : [];
        found = features
          .map((f) => {
            const coords = f.geometry?.coordinates;
            const p = f.properties ?? {};
            if (!coords || coords.length < 2) return null;
            const parts = [p.name, p.street, p.city || p.county, p.state].filter(Boolean);
            return {
              label: parts.join(', ') || `${coords[1].toFixed(5)}, ${coords[0].toFixed(5)}`,
              city: p.city || p.county || p.state || '',
              lat: coords[1],
              lng: coords[0]
            };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null);
      }
    } catch {
      // Fallback to Nominatim below
    }

    // 2) Fallback to Nominatim OpenStreetMap (Indonesia)
    if (!found.length) {
      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=id&limit=6&q=${encodeURIComponent(q)}`
      );
      if (nomRes.ok) {
        const nomData = (await nomRes.json()) as Array<{
          display_name?: string;
          lat?: string;
          lon?: string;
          address?: { city?: string; town?: string; county?: string; state?: string };
        }>;
        found = (Array.isArray(nomData) ? nomData : [])
          .map((item) => {
            const latNum = Number(item.lat);
            const lonNum = Number(item.lon);
            if (!Number.isFinite(latNum) || !Number.isFinite(lonNum)) return null;
            const city =
              item.address?.city ||
              item.address?.town ||
              item.address?.county ||
              item.address?.state ||
              '';
            return {
              label: item.display_name || `${latNum.toFixed(5)}, ${lonNum.toFixed(5)}`,
              city,
              lat: latNum,
              lng: lonNum
            };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null);
      }
    }

    searchResults.value = found;
    if (!found.length && !autoTrigger) {
      geoError.value = 'Lokasi tidak ditemukan, coba klik langsung di peta.';
    }
  } catch {
    if (!autoTrigger) {
      geoError.value = 'Gagal mencari lokasi. Klik langsung di peta untuk pin point.';
    }
  } finally {
    isSearching.value = false;
  }
}

watch(searchQuery, (val) => {
  if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
  const trimmed = val.trim();
  if (!trimmed) {
    searchResults.value = [];
    geoError.value = '';
    return;
  }
  if (trimmed === lastPickedLabel) return;
  if (trimmed.length < 3) return;
  searchDebounceTimer = setTimeout(() => {
    void handleSearch(true);
  }, 350);
});

function pickSearchResult(item: { label: string; city: string; lat: number; lng: number }): void {
  lastPickedLabel = item.label;
  setMarkerPosition(item.lat, item.lng, true);
  searchResults.value = [];
  searchQuery.value = item.label;
  emit('selectPlace', { address: item.label, city: item.city });
}

async function reverseGeocode(lat: number, lng: number): Promise<void> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`
    );
    if (!res.ok) return;
    const data = (await res.json()) as {
      display_name?: string;
      address?: { city?: string; town?: string; county?: string; state?: string };
    };
    if (data?.display_name) {
      lastPickedLabel = data.display_name;
      searchQuery.value = data.display_name;
      const city =
        data.address?.city ||
        data.address?.town ||
        data.address?.county ||
        data.address?.state ||
        '';
      emit('selectPlace', { address: data.display_name, city });
    }
  } catch {
    // Non-fatal reverse geocode
  }
}

function handleUseMyLocation(): void {
  if (isLocating.value) return;
  if (!navigator.geolocation) {
    geoError.value = 'Browser tidak mendukung geolokasi.';
    return;
  }
  if (typeof window !== 'undefined' && window.isSecureContext === false) {
    geoError.value = 'Izin lokasi hanya aktif di HTTPS atau http://localhost:5173. Silakan buka melalui localhost/HTTPS.';
    return;
  }
  geoError.value = '';
  geoInfo.value = '';
  isLocating.value = true;

  let settled = false;
  const finishError = (msg: string) => {
    if (settled) return;
    settled = true;
    clearTimeout(hardTimer);
    isLocating.value = false;
    geoError.value = msg;
  };

  const hardTimer = setTimeout(() => {
    finishError('Izin lokasi tidak merespons. Pastikan Location Services aktif untuk browser di System Settings, lalu klik Lokasi Saya lagi.');
  }, 11000);

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      if (settled) return;
      settled = true;
      clearTimeout(hardTimer);
      isLocating.value = false;
      const { latitude, longitude, accuracy } = pos.coords;
      setMarkerPosition(latitude, longitude, true);
      void reverseGeocode(latitude, longitude);
      if (Number.isFinite(accuracy) && accuracy > 150) {
        geoInfo.value = `Akurasi perangkat ±${Math.round(accuracy)} m. Anda dapat menggeser pin hijau untuk presisi tambahan.`;
      }
    },
    (err) => {
      if (err.code === err.PERMISSION_DENIED) {
        finishError('Akses lokasi ditolak. Wajib izinkan (Allow) lokasi pada ikon di sebelah kiri URL browser lalu coba lagi.');
        return;
      }
      finishError('Gagal mendapatkan koordinat GPS perangkat. Pastikan Location Services aktif lalu coba lagi.');
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
  );
}

function handleManualLat(e: Event): void {
  const raw = (e.target as HTMLInputElement).value.trim();
  if (!raw) {
    emit('update:lat', null);
    return;
  }
  const num = Number(raw);
  if (Number.isFinite(num) && num >= -90 && num <= 90) {
    emit('update:lat', roundCoord(num));
    if (props.lng !== null) {
      setMarkerPosition(num, props.lng, true);
    }
  }
}

function handleManualLng(e: Event): void {
  const raw = (e.target as HTMLInputElement).value.trim();
  if (!raw) {
    emit('update:lng', null);
    return;
  }
  const num = Number(raw);
  if (Number.isFinite(num) && num >= -180 && num <= 180) {
    emit('update:lng', roundCoord(num));
    if (props.lat !== null) {
      setMarkerPosition(props.lat, num, true);
    }
  }
}

onMounted(async () => {
  await nextTick();
  if (!mapContainerRef.value) return;

  const initLat = props.lat ?? DEFAULT_LAT;
  const initLng = props.lng ?? DEFAULT_LNG;

  map = L.map(mapContainerRef.value, {
    center: [initLat, initLng],
    zoom: props.lat !== null && props.lng !== null ? 15 : 12,
    attributionControl: false
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19
  }).addTo(map);

  if (props.lat !== null && props.lng !== null) {
    setMarkerPosition(props.lat, props.lng, false);
  }

  map.on('click', (e: L.LeafletMouseEvent) => {
    setMarkerPosition(e.latlng.lat, e.latlng.lng, false);
  });

  setTimeout(() => {
    map?.invalidateSize();
  }, 150);
});

watch(
  () => [props.lat, props.lng] as const,
  ([newLat, newLng]) => {
    if (!map) return;
    if (newLat !== null && newLng !== null) {
      const current = marker?.getLatLng();
      if (!current || roundCoord(current.lat) !== roundCoord(newLat) || roundCoord(current.lng) !== roundCoord(newLng)) {
        setMarkerPosition(newLat, newLng, true);
      }
    } else if (marker) {
      map.removeLayer(marker);
      marker = null;
    }
  }
);

onBeforeUnmount(() => {
  if (searchDebounceTimer) {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = null;
  }
  if (map) {
    map.remove();
    map = null;
    marker = null;
  }
});
</script>

<template>
  <div class="cms-map-picker">
    <div class="cms-map-head">
      <label>Pin Point Lokasi di Peta</label>
      <div class="cms-map-head-actions">
        <button type="button" class="cms-map-mini-btn" :disabled="isLocating" @click="handleUseMyLocation">
          <i class="ri-crosshair-2-line" aria-hidden="true"></i> {{ isLocating ? 'Mencari GPS...' : 'Lokasi Saya' }}
        </button>
        <button
          v-if="lat !== null && lng !== null"
          type="button"
          class="cms-map-mini-btn is-muted"
          @click="clearMarker"
        >
          <i class="ri-close-line" aria-hidden="true"></i> Hapus Pin
        </button>
      </div>
    </div>

    <div class="cms-map-search-row">
      <input
        v-model="searchQuery"
        type="search"
        class="cms-input"
        placeholder="Cari jalan / area (misal: Margonda Depok)..."
        @keydown.enter.prevent="handleSearch(false)"
      />
      <button type="button" class="cms-map-search-btn" :disabled="isSearching" @click="handleSearch(false)">
        <i class="ri-search-line" aria-hidden="true"></i>
        <span>{{ isSearching ? '...' : 'Cari' }}</span>
      </button>
    </div>

    <ul v-if="searchResults.length" class="cms-map-results">
      <li v-for="(item, idx) in searchResults" :key="idx">
        <button type="button" @click="pickSearchResult(item)">
          <i class="ri-map-pin-line" aria-hidden="true"></i>
          <span>{{ item.label }}</span>
        </button>
      </li>
    </ul>

    <p v-if="geoError" class="cms-map-error">{{ geoError }}</p>
    <p v-if="geoInfo" class="cms-map-info">{{ geoInfo }}</p>

    <div ref="mapContainerRef" class="cms-map-canvas"></div>

    <div class="cms-map-coords">
      <div class="cms-field">
        <label>Latitude</label>
        <input
          :value="lat ?? ''"
          type="number"
          step="0.000001"
          min="-90"
          max="90"
          class="cms-input"
          placeholder="-6.402484"
          @change="handleManualLat"
        />
      </div>
      <div class="cms-field">
        <label>Longitude</label>
        <input
          :value="lng ?? ''"
          type="number"
          step="0.000001"
          min="-180"
          max="180"
          class="cms-input"
          placeholder="106.794243"
          @change="handleManualLng"
        />
      </div>
    </div>
    <p class="cms-map-hint">Klik peta atau geser pin hijau untuk menentukan titik koordinat lokasi secara presisi.</p>
  </div>
</template>

<style scoped>
.cms-map-picker {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  background: var(--surface-elevated);
}

.cms-map-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.cms-map-head label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
}

.cms-map-head-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.cms-map-mini-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--accent-border);
  background: var(--accent-soft);
  color: var(--accent-bright);
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
}

.cms-map-mini-btn.is-muted {
  border-color: var(--border-default);
  background: transparent;
  color: var(--text-secondary);
}

.cms-map-search-row {
  display: flex;
  gap: 8px;
}

.cms-map-search-row .cms-input {
  flex: 1;
}

.cms-map-search-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0 12px;
  border-radius: var(--radius-md);
  border: 1px solid var(--accent-border);
  background: var(--accent-soft);
  color: var(--accent-bright);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}

.cms-map-results {
  list-style: none;
  margin: 0;
  padding: 4px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-default);
  background: var(--surface-card);
  max-height: 130px;
  overflow-y: auto;
}

.cms-map-results button {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border: 0;
  background: transparent;
  color: var(--text-primary);
  font-size: 11.5px;
  text-align: left;
  cursor: pointer;
  border-radius: var(--radius-sm);
}

.cms-map-results button:hover {
  background: var(--surface-hover);
}

.cms-map-canvas {
  width: 100%;
  height: 210px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-default);
  overflow: hidden;
  z-index: 1;
}

.cms-map-coords {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.cms-map-error {
  margin: 0;
  font-size: 11px;
  color: var(--danger);
}

.cms-map-info {
  margin: 0;
  font-size: 11px;
  color: #fbbf24;
}

.cms-map-hint {
  margin: 0;
  font-size: 11px;
  color: var(--text-muted);
}

:deep(.cms-map-pin-icon) {
  background: transparent;
  border: 0;
}

:deep(.cms-map-pin-dot) {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  color: #2eb872;
  font-size: 30px;
  filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.55));
}
</style>
