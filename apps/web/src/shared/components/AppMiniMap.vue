<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const props = withDefaults(
  defineProps<{
    lat: number;
    lng: number;
    zoom?: number;
    height?: string;
    label?: string;
  }>(),
  {
    zoom: 14,
    height: '170px',
    label: ''
  }
);

const mapEl = ref<HTMLElement | null>(null);
let map: L.Map | null = null;
let marker: L.Marker | null = null;

function createPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'mini-map-pin-wrap',
    html: '<div class="mini-map-pin"><i class="ri-map-pin-2-fill" aria-hidden="true"></i></div>',
    iconSize: [30, 36],
    iconAnchor: [15, 34]
  });
}

function syncView(): void {
  if (!map) return;
  const coords: L.LatLngExpression = [props.lat, props.lng];
  map.setView(coords, props.zoom, { animate: false });
  if (marker) {
    marker.setLatLng(coords);
  } else {
    marker = L.marker(coords, { icon: createPinIcon() }).addTo(map);
  }
  if (props.label) {
    marker.bindTooltip(props.label, { direction: 'top', offset: [0, -30] });
  }
}

onMounted(() => {
  if (!mapEl.value) return;
  map = L.map(mapEl.value, {
    center: [props.lat, props.lng],
    zoom: props.zoom,
    attributionControl: false,
    zoomControl: true,
    scrollWheelZoom: false
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19
  }).addTo(map);

  syncView();
});

watch(
  () => [props.lat, props.lng, props.zoom, props.label] as const,
  () => {
    syncView();
  }
);

onBeforeUnmount(() => {
  map?.remove();
  map = null;
  marker = null;
});
</script>

<template>
  <div ref="mapEl" class="mini-map-canvas" :style="{ height }"></div>
</template>

<style scoped>
.mini-map-canvas {
  width: 100%;
  border-radius: var(--radius-sm);
  overflow: hidden;
  background: var(--bg-canvas);
  z-index: 1;
}
</style>

<style>
.mini-map-pin-wrap {
  background: transparent;
  border: none;
}

.mini-map-pin {
  width: 28px;
  height: 28px;
  border-radius: 50% 50% 50% 0;
  transform: rotate(-45deg);
  background: #2eb872;
  border: 1.5px solid #ffffff;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.45);
  display: grid;
  place-items: center;
}

.mini-map-pin i {
  transform: rotate(45deg);
  color: #ffffff;
  font-size: 14px;
  line-height: 1;
}
</style>
