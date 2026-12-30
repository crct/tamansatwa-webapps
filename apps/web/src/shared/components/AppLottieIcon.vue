<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import lottie, { type AnimationItem } from 'lottie-web';

const props = withDefaults(
  defineProps<{
    src: string;
    size?: number;
  }>(),
  {
    size: 30
  }
);

const containerRef = ref<HTMLElement | null>(null);
let anim: AnimationItem | null = null;

function recolorStrokes(): void {
  const el = containerRef.value;
  if (!el) return;
  const paths = el.querySelectorAll('path[stroke="rgb(0,0,0)"], path[stroke="#000000"], path[stroke="#000"]');
  paths.forEach((p) => {
    p.setAttribute('stroke', '#b4b4b4');
  });
}

function mountAnimation(): void {
  if (anim) {
    anim.destroy();
    anim = null;
  }
  if (!containerRef.value || !props.src) return;

  anim = lottie.loadAnimation({
    container: containerRef.value,
    renderer: 'svg',
    loop: false,
    autoplay: true,
    path: props.src
  });

  anim.addEventListener('DOMLoaded', recolorStrokes);
}

function replay(): void {
  anim?.goToAndPlay(0, true);
}

onMounted(mountAnimation);

watch(() => props.src, mountAnimation);

onBeforeUnmount(() => {
  anim?.destroy();
  anim = null;
});
</script>

<template>
  <span
    ref="containerRef"
    class="app-lottie-icon"
    :style="{ width: `${size}px`, height: `${size}px` }"
    aria-hidden="true"
    @mouseenter="replay"
  ></span>
</template>

<style scoped>
.app-lottie-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.app-lottie-icon :deep(svg) {
  width: 100%;
  height: 100%;
  display: block;
}
</style>
