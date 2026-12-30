<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { POPUP_BANNER_PRESETS, type PopupBannerPresetKey } from '@tamansatwa/shared';

const props = defineProps<{
  isOpen: boolean;
  title?: string;
  subtitle?: string;
  imageUrl?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  presetKey?: PopupBannerPresetKey | null;
}>();

const emit = defineEmits<{
  close: [];
}>();

function resolveImg(raw?: string): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (val.startsWith('http://') || val.startsWith('https://') || val.startsWith('/') || val.startsWith('data:')) {
    return val;
  }
  return `/${val}`;
}

const activePreset = computed(() => {
  if (props.presetKey) {
    const exact = POPUP_BANNER_PRESETS.find((p) => p.key === props.presetKey);
    if (exact) return exact;
  }
  const url = String(props.ctaUrl || '').toLowerCase();
  const img = String(props.imageUrl || '').toLowerCase();
  if (url.includes('makanan-anjing') || img.includes('makanan-anjing') || img.includes('popup-dog')) {
    return POPUP_BANNER_PRESETS[1];
  }
  if (url.includes('daftar-petspot') || img.includes('petspot')) {
    return POPUP_BANNER_PRESETS[2];
  }
  return POPUP_BANNER_PRESETS[0];
});

const stageClass = computed(() => 'is-artwork');

const artworkSrc = computed(() => {
  const custom = String(props.imageUrl || '').trim();
  if (custom && /\.(mp4|webm|mov)(\?|$)/i.test(custom)) return custom;
  const map: Record<PopupBannerPresetKey, string> = {
    cat_food: '/images/popup-cat-banner.png',
    dog_food: '/images/popup-dog-banner.png?v=3',
    petspot_register: '/images/popup-petspot-banner.png'
  };
  return map[activePreset.value.key] || map.cat_food;
});

const isCatVideo = computed(
  () => activePreset.value.key === 'cat_food' || /\.(mp4|webm|mov)(\?|$)/i.test(String(props.imageUrl || ''))
);
const videoSrc = computed(() => {
  const custom = String(props.imageUrl || '').trim();
  if (/\.(mp4|webm|mov)(\?|$)/i.test(custom)) return custom;
  return '/images/popup-cat-banner.mp4';
});
const previewVideoRef = ref<HTMLVideoElement | null>(null);
const previewCanvasRef = ref<HTMLCanvasElement | null>(null);
let previewRaf = 0;

function stopPreviewLoop() {
  if (previewRaf) {
    cancelAnimationFrame(previewRaf);
    previewRaf = 0;
  }
  try {
    previewVideoRef.value?.pause();
  } catch {
    // ignore
  }
}

function startPreviewLoop() {
  stopPreviewLoop();
  const v = previewVideoRef.value;
  const c = previewCanvasRef.value;
  if (!v || !c) return;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  const tick = () => {
    if (!props.isOpen || !isCatVideo.value) return;
    if (v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0) {
      if (c.width !== v.videoWidth || c.height !== v.videoHeight) {
        c.width = v.videoWidth;
        c.height = v.videoHeight;
      }
      ctx.drawImage(v, 0, 0, c.width, c.height);
      const img = ctx.getImageData(0, 0, c.width, c.height);
      const d = img.data;
      const w = img.width;
      const h = img.height;
      const total = w * h;
      const visited = new Uint8Array(total);
      const queue = new Int32Array(total);
      let head = 0;
      let tail = 0;
      const isBg = (idx: number) => {
        const o = idx * 4;
        const r = d[o] ?? 0;
        const g = d[o + 1] ?? 0;
        const b = d[o + 2] ?? 0;
        const mx = Math.max(r, g, b);
        const mn = Math.min(r, g, b);
        return mx < 48 && mx - mn < 16;
      };
      const enq = (idx: number) => {
        if (visited[idx]) return;
        visited[idx] = 1;
        if (isBg(idx)) queue[tail++] = idx;
      };
      for (let x = 0; x < w; x++) {
        enq(x);
        enq((h - 1) * w + x);
      }
      for (let y = 1; y < h - 1; y++) {
        enq(y * w);
        enq(y * w + (w - 1));
      }
      while (head < tail) {
        const curr = queue[head++]!;
        d[curr * 4 + 3] = 0;
        const cx = curr % w;
        const cy = (curr - cx) / w;
        if (cx > 0) enq(curr - 1);
        if (cx < w - 1) enq(curr + 1);
        if (cy > 0) enq(curr - w);
        if (cy < h - 1) enq(curr + w);
      }
      ctx.putImageData(img, 0, 0);
    }
    previewRaf = requestAnimationFrame(tick);
  };

  v.play().catch(() => {});
  previewRaf = requestAnimationFrame(tick);
}

watch(
  () => [props.isOpen, isCatVideo.value] as const,
  ([open, videoMode]) => {
    if (open && videoMode) {
      setTimeout(startPreviewLoop, 60);
    } else {
      stopPreviewLoop();
    }
  },
  { immediate: true }
);

onBeforeUnmount(stopPreviewLoop);
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      class="cms-popup-preview-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Preview Popup Banner"
      @click.self="emit('close')"
    >
      <div class="cms-popup-preview-stage" :class="stageClass">
        <span class="cms-popup-preview-tag">Preview Tampilan Storefront</span>

        <button type="button" class="cms-popup-artwork-btn" @click="emit('close')">
          <template v-if="isCatVideo">
            <video
              ref="previewVideoRef"
              :src="videoSrc"
              autoplay
              muted
              loop
              playsinline
              preload="auto"
              style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;"
            ></video>
            <canvas
              ref="previewCanvasRef"
              class="cms-popup-artwork-img"
              :aria-label="title?.trim() || activePreset.title"
            ></canvas>
          </template>
          <img
            v-else
            :src="artworkSrc"
            :alt="title?.trim() || activePreset.title"
            class="cms-popup-artwork-img"
          />
        </button>

        <button
          type="button"
          class="cms-popup-close"
          aria-label="Tutup preview"
          @click="emit('close')"
        >
          <i class="ri-close-line" aria-hidden="true"></i>
        </button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.cms-popup-preview-overlay {
  position: fixed;
  inset: 0;
  z-index: 9990;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px 16px;
  background: rgba(0, 0, 0, 0.72);
  backdrop-filter: blur(4px);
}

.cms-popup-preview-stage {
  position: relative;
  width: 100%;
  max-width: 340px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  font-family: 'Quicksand', sans-serif;
  user-select: none;
}

.cms-popup-preview-stage * {
  font-family: 'Quicksand', sans-serif;
}

.cms-popup-preview-tag {
  margin-bottom: 12px;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.25);
  color: rgba(255, 255, 255, 0.88);
  font-size: 11px;
  font-weight: 600;
}

.cms-popup-kicker {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 14px;
  border-radius: 999px;
  background: linear-gradient(135deg, #2eb872 0%, #15803d 100%);
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  box-shadow: 0 6px 18px rgba(46, 184, 114, 0.42);
  margin-bottom: 8px;
}

.cms-popup-headline {
  margin: 0;
  font-size: 28px;
  line-height: 1.05;
  font-weight: 900;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: #ffffff;
  text-shadow:
    0 3px 0 #0f5132,
    0 6px 18px rgba(0, 0, 0, 0.72);
}

.cms-popup-subline {
  margin: 4px 0 12px;
  font-size: 14px;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #fde047;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.85);
}

/* Cat Theme */
.cms-popup-visual {
  position: relative;
  width: 280px;
  height: 170px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  margin-bottom: -14px;
  z-index: 2;
}

.cms-popup-pedestal {
  position: absolute;
  bottom: 2px;
  left: 50%;
  transform: translateX(-50%);
  width: 248px;
  height: 44px;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, #34d399 0%, #059669 62%, #065f46 100%);
  box-shadow:
    0 10px 26px rgba(16, 185, 129, 0.55),
    inset 0 3px 6px rgba(255, 255, 255, 0.45);
  z-index: 1;
}

.cms-popup-pack {
  position: absolute;
  bottom: 18px;
  width: 108px;
  height: 126px;
  object-fit: cover;
  border-radius: 14px;
  border: 2.5px solid rgba(255, 255, 255, 0.92);
  box-shadow: 0 14px 28px rgba(0, 0, 0, 0.52);
  background: #ffffff;
}

.cms-popup-pack.is-left {
  left: 14px;
  transform: rotate(-11deg) scale(0.9);
  z-index: 2;
}

.cms-popup-pack.is-right {
  right: 14px;
  transform: rotate(11deg) scale(0.9);
  z-index: 2;
}

.cms-popup-pack.is-center {
  left: 50%;
  bottom: 22px;
  width: 120px;
  height: 140px;
  transform: translateX(-50%);
  z-index: 3;
}

.cms-popup-sparkle {
  position: absolute;
  font-size: 16px;
  line-height: 1;
  color: #fde047;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.65);
  z-index: 4;
}

.cms-popup-sparkle.is-1 { top: 8px; left: 10px; }
.cms-popup-sparkle.is-2 { top: 14px; right: 12px; }
.cms-popup-sparkle.is-3 { bottom: 32px; left: 0; font-size: 13px; }
.cms-popup-sparkle.is-4 { bottom: 36px; right: 2px; font-size: 13px; }

/* Dog Theme */
.cms-popup-preview-stage.is-dog,
.cms-popup-preview-stage.is-artwork {
  max-width: 316px;
}

.cms-popup-artwork-btn {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.cms-popup-artwork-img {
  display: block;
  width: 100%;
  max-height: 74vh;
  object-fit: contain;
  height: auto;
  filter: drop-shadow(0 16px 32px rgba(0, 0, 0, 0.55));
}

.cms-popup-dog-kicker3d svg {
  width: 100%;
  height: 100%;
  overflow: visible;
}

.cms-popup-dog-kicker3d text {
  font-family: 'Quicksand', sans-serif;
  font-weight: 700;
  paint-order: stroke fill;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.cms-popup-dog-poster {
  position: relative;
  width: 312px;
  height: 276px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  margin-bottom: -14px;
  z-index: 3;
}

.cms-popup-dog-typo {
  position: absolute;
  top: 4px;
  left: 0;
  right: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 1;
  pointer-events: none;
}

.cms-popup-dog-tilt-top {
  align-self: flex-start;
  margin-left: 34px;
  margin-bottom: -2px;
  transform: rotate(-12deg);
  padding: 2px 10px;
  border-radius: 999px;
  background: #1f2937;
  border: 1px solid rgba(253, 224, 71, 0.6);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.03em;
  color: #fde047;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
}

.cms-popup-dog-big {
  font-weight: 700;
  text-transform: uppercase;
  line-height: 0.98;
  letter-spacing: 0.01em;
  paint-order: stroke fill;
  -webkit-text-stroke: 8px #ffffff;
  text-shadow: none;
}

.cms-popup-dog-big.is-line1 {
  font-size: 40px;
  color: #fde047;
}

.cms-popup-dog-big.is-line2 {
  font-size: 48px;
  color: #2eb872;
}

.cms-popup-dog-tilt-side {
  position: absolute;
  right: 6px;
  top: 64px;
  transform: rotate(10deg);
  padding: 3px 10px;
  border-radius: 999px;
  background: #2eb872;
  border: 1.5px solid #ffffff;
  font-size: 12px;
  font-weight: 700;
  color: #ffffff;
  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.45);
}

.cms-popup-dog-offer {
  position: absolute;
  left: -4px;
  bottom: 20px;
  z-index: 4;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  pointer-events: none;
}

.cms-popup-dog-offer-kicker {
  font-size: 11px;
  font-weight: 700;
  line-height: 1.1;
  color: #e5e7eb;
  margin-bottom: 1px;
}

.cms-popup-dog-offer-pct {
  font-size: 28px;
  line-height: 0.9;
  font-weight: 700;
  color: #fde047;
}

.cms-popup-dog-offer-word {
  font-size: 21px;
  line-height: 0.95;
  font-weight: 700;
  color: #fde047;
  margin-bottom: 3px;
}

.cms-popup-dog-offer-brush {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 12px;
}

.cms-popup-dog-offer-brush svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
}

.cms-popup-dog-offer-brush span {
  position: relative;
  z-index: 1;
  font-size: 10px;
  font-weight: 700;
  color: #ffffff;
  white-space: nowrap;
}

.cms-popup-dog-heart {
  position: absolute;
  right: 16px;
  bottom: 92px;
  z-index: 4;
  font-size: 22px;
  color: #2eb872;
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.55));
  transform: rotate(12deg);
}

.cms-popup-dog-portrait {
  position: relative;
  width: 194px;
  height: auto;
  max-height: 186px;
  object-fit: contain;
  filter: drop-shadow(0 14px 24px rgba(0, 0, 0, 0.62));
  z-index: 3;
}

.cms-popup-dog-treat {
  position: absolute;
  bottom: 6px;
  right: 0;
  width: 96px;
  height: 96px;
  object-fit: contain;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  background: transparent;
  filter: drop-shadow(0 8px 14px rgba(0, 0, 0, 0.45));
  z-index: 4;
  pointer-events: none;
}

.cms-popup-preview-stage.is-dog .cms-popup-badge-box {
  width: 268px;
  padding: 0;
  border-radius: 0;
  background: transparent;
  border: 0;
  box-shadow: none;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.cms-popup-preview-stage.is-dog .cms-popup-period {
  position: relative;
  z-index: 2;
  margin: 0 0 -10px;
  padding: 4px 14px;
  border-radius: 999px;
  background: #fde047;
  border: 2px solid #ffffff;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.2;
  white-space: nowrap;
  color: #111827;
}

.cms-popup-preview-stage.is-dog .cms-popup-cta {
  position: relative;
  z-index: 1;
  padding: 16px 18px 12px;
  border-radius: 24px;
  background: #2eb872;
  border: 2px solid #ffffff;
  color: #ffffff;
  box-shadow: none;
}

/* PetSpot Theme */
.cms-popup-preview-stage.is-petspot .cms-popup-kicker {
  background: linear-gradient(135deg, #fde047 0%, #facc15 100%);
  color: #111827;
  box-shadow: 0 6px 18px rgba(250, 204, 21, 0.35);
}

.cms-popup-petspot-visual {
  position: relative;
  width: 284px;
  height: 174px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: -12px;
  z-index: 2;
}

.cms-popup-radar {
  position: absolute;
  width: 168px;
  height: 168px;
  border-radius: 50%;
  border: 2px dashed rgba(52, 211, 153, 0.65);
  background: radial-gradient(circle, rgba(16, 185, 129, 0.28) 0%, rgba(16, 185, 129, 0) 72%);
}

.cms-popup-spot-card {
  position: absolute;
  width: 96px;
  height: 112px;
  border-radius: 16px;
  overflow: hidden;
  border: 2.5px solid rgba(255, 255, 255, 0.92);
  box-shadow: 0 14px 28px rgba(0, 0, 0, 0.55);
  background: #0f172a;
}

.cms-popup-spot-card img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cms-popup-spot-card span {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 4px 6px;
  background: linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.85) 100%);
  color: #ffffff;
  font-size: 10px;
  font-weight: 700;
}

.cms-popup-spot-card.is-left { left: 10px; bottom: 18px; transform: rotate(-9deg); z-index: 2; }
.cms-popup-spot-card.is-right { right: 10px; bottom: 18px; transform: rotate(9deg); z-index: 2; }
.cms-popup-spot-card.is-center {
  width: 112px;
  height: 128px;
  left: 50%;
  bottom: 22px;
  transform: translateX(-50%);
  z-index: 3;
}

.cms-popup-pin-badge {
  position: absolute;
  top: 4px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 4;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, #2eb872 0%, #059669 100%);
  border: 2.5px solid #ffffff;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  box-shadow: 0 8px 18px rgba(0, 0, 0, 0.45);
}

.cms-popup-preview-stage.is-petspot .cms-popup-badge-box {
  background: linear-gradient(155deg, #111827 0%, #064e3b 65%, #065f46 100%);
  border: 1.5px solid rgba(250, 204, 21, 0.45);
}

.cms-popup-preview-stage.is-petspot .cms-popup-discount-value {
  font-size: 38px;
}

.cms-popup-preview-stage.is-petspot .cms-popup-cta {
  background: linear-gradient(135deg, #fde047 0%, #facc15 60%, #eab308 100%);
  color: #111827;
  box-shadow: 0 8px 20px rgba(250, 204, 21, 0.35);
}

/* Shared Bottom Badge & Close */
.cms-popup-badge-box {
  position: relative;
  z-index: 3;
  width: 248px;
  padding: 18px 16px 16px;
  border-radius: 22px;
  background: linear-gradient(155deg, #10b981 0%, #059669 55%, #047857 100%);
  box-shadow:
    0 18px 38px rgba(0, 0, 0, 0.52),
    inset 0 1px 1px rgba(255, 255, 255, 0.35);
  color: #ffffff;
}

.cms-popup-discount-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.cms-popup-discount-label {
  font-size: 16px;
  font-weight: 800;
  line-height: 1.05;
  text-align: right;
  text-transform: uppercase;
  white-space: pre-line;
}

.cms-popup-discount-value {
  font-size: 46px;
  font-weight: 900;
  line-height: 0.92;
  letter-spacing: -0.03em;
  color: #fde047;
  text-shadow: 0 3px 10px rgba(0, 0, 0, 0.35);
}

.cms-popup-period {
  margin: 8px 0 12px;
  display: inline-block;
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.24);
  font-size: 11px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.94);
}

.cms-popup-cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 11px 16px;
  border: 0;
  border-radius: 12px;
  background: linear-gradient(135deg, #fde047 0%, #facc15 60%, #eab308 100%);
  color: #111827;
  font-size: 14px;
  font-weight: 800;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  box-shadow: 0 8px 20px rgba(250, 204, 21, 0.36);
  cursor: pointer;
}

.cms-popup-close {
  margin-top: 16px;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1.5px solid rgba(255, 255, 255, 0.72);
  background: rgba(15, 23, 42, 0.55);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  cursor: pointer;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
}
</style>
