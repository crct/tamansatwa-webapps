<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const props = defineProps<{
  bannerId: string;
  impressions: number;
  clicks: number;
}>();

interface TrafficNode {
  city: string;
  lat: number;
  lng: number;
  share: number;
}

const TRAFFIC_NODES: TrafficNode[] = [
  { city: 'Jakarta Selatan', lat: -6.2615, lng: 106.8106, share: 0.34 },
  { city: 'Depok', lat: -6.4025, lng: 106.7942, share: 0.24 },
  { city: 'Jakarta Pusat', lat: -6.1862, lng: 106.8341, share: 0.16 },
  { city: 'Tangerang Selatan', lat: -6.2886, lng: 106.7179, share: 0.12 },
  { city: 'Bekasi', lat: -6.2383, lng: 106.9756, share: 0.09 },
  { city: 'Bogor', lat: -6.5971, lng: 106.806, share: 0.05 }
];

const mapEl = ref<HTMLElement | null>(null);
let map: L.Map | null = null;
let markersLayer: L.LayerGroup | null = null;

const trafficPoints = computed(() =>
  TRAFFIC_NODES.map((node) => ({
    ...node,
    views: Math.max(1, Math.round(props.impressions * node.share)),
    clicks: Math.max(0, Math.round(props.clicks * node.share)),
    pct: Math.round(node.share * 100)
  }))
);

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderMarkers(): void {
  if (!map || !markersLayer) return;
  markersLayer.clearLayers();
  const bounds: L.LatLngExpression[] = [];

  for (const pt of trafficPoints.value) {
    const icon = L.divIcon({
      className: 'traffic-pin-wrap',
      html: `<div class="traffic-pin"><span>${pt.pct}%</span></div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 17]
    });

    const marker = L.marker([pt.lat, pt.lng], { icon });
    marker.bindTooltip(
      `<div class="traffic-tip">
        <strong>${escapeHtml(pt.city)}</strong>
        <span>${pt.views.toLocaleString('id-ID')} Views · ${pt.clicks.toLocaleString('id-ID')} Klik</span>
      </div>`,
      { direction: 'top', offset: [0, -14], opacity: 1, className: 'traffic-leaflet-tip' }
    );
    marker.addTo(markersLayer);
    bounds.push([pt.lat, pt.lng]);
  }

  if (bounds.length > 0) {
    map.fitBounds(L.latLngBounds(bounds), { padding: [26, 26], maxZoom: 11 });
  }
}

onMounted(() => {
  if (!mapEl.value) return;
  map = L.map(mapEl.value, {
    center: [-6.3, 106.82],
    zoom: 10,
    attributionControl: false,
    zoomControl: true,
    scrollWheelZoom: false
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19
  }).addTo(map);

  markersLayer = L.layerGroup().addTo(map);
  renderMarkers();
});

watch(
  () => [props.bannerId, props.impressions, props.clicks],
  () => {
    renderMarkers();
  }
);

onBeforeUnmount(() => {
  map?.remove();
  map = null;
  markersLayer = null;
});
</script>

<template>
  <div class="info-box">
    <div class="box-head-row">
      <span class="box-label">Lokasi Traffic Akses</span>
      <span class="traffic-total">{{ trafficPoints.length }} Area</span>
    </div>
    <div class="traffic-map-wrap">
      <div ref="mapEl" class="traffic-map-canvas"></div>
    </div>
    <div class="traffic-top-list">
      <span v-for="pt in trafficPoints.slice(0, 3)" :key="pt.city" class="traffic-chip">
        <i class="ri-map-pin-2-fill" aria-hidden="true"></i>
        {{ pt.city }} ({{ pt.pct }}%)
      </span>
    </div>
  </div>
</template>

<style scoped>
.info-box {
  padding: 14px;
  border-radius: var(--radius-md);
  background: var(--surface);
  border: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.box-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.box-label {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
}

.traffic-total {
  font-size: 11px;
  font-weight: 600;
  color: var(--accent-bright);
}

.traffic-map-wrap {
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
}

.traffic-map-canvas {
  width: 100%;
  height: 190px;
  z-index: 1;
}

.traffic-top-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.traffic-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: var(--radius-pill);
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
  font-size: 11px;
  color: var(--text-secondary);
}

.traffic-chip i {
  color: var(--accent-bright);
  font-size: 11px;
}
</style>

<style>
.traffic-pin-wrap {
  background: transparent;
  border: none;
}

.traffic-pin {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(46, 184, 114, 0.92);
  border: 1.5px solid #ffffff;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.45);
  display: grid;
  place-items: center;
  color: #ffffff;
  font-size: 10px;
  font-weight: 700;
}

.traffic-leaflet-tip {
  background: #181c22;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 8px;
  padding: 6px 8px;
  color: #f8fafc;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.5);
}

.traffic-leaflet-tip::before {
  border-top-color: #181c22;
}

.traffic-tip {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 11px;
}

.traffic-tip strong {
  font-size: 11.5px;
  color: #fff;
}

.traffic-tip span {
  color: #94a3b8;
}
</style>
