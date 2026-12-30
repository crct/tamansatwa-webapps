<script setup lang="ts">
import { computed, ref, watch } from 'vue';

const props = withDefaults(
  defineProps<{
    src?: string | null;
    alt: string;
    size?: 'sm' | 'md' | 'wide';
    shape?: 'rounded' | 'circle';
    fit?: 'cover' | 'contain';
    fallbackIcon?: string;
    fallbackText?: string;
  }>(),
  {
    src: null,
    size: 'md',
    shape: 'rounded',
    fit: 'cover',
    fallbackIcon: 'ri-image-line',
    fallbackText: ''
  }
);

const hasError = ref(false);

const resolvedSrc = computed(() => {
  const raw = props.src?.trim();
  if (!raw) return '';
  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('/') || raw.startsWith('data:')) {
    return raw;
  }
  return `/${raw}`;
});

const isVideo = computed(
  () =>
    /\.(mp4|webm|mov)(\?.*)?$/i.test(resolvedSrc.value) ||
    resolvedSrc.value.startsWith('data:video/')
);

watch(resolvedSrc, () => {
  hasError.value = false;
});
</script>

<template>
  <span class="app-thumb" :class="[`app-thumb--${size}`, `app-thumb--${shape}`, `app-thumb--${fit}`]">
    <video
      v-if="resolvedSrc && !hasError && isVideo"
      :src="resolvedSrc"
      muted
      playsinline
      preload="metadata"
      @error="hasError = true"
    />
    <img
      v-else-if="resolvedSrc && !hasError"
      :src="resolvedSrc"
      :alt="alt"
      loading="lazy"
      @error="hasError = true"
    />
    <span v-else-if="fallbackText" class="app-thumb__text">{{ fallbackText }}</span>
    <i v-else :class="fallbackIcon" class="app-thumb__icon" aria-hidden="true"></i>
  </span>
</template>

<style scoped>
.app-thumb {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
}

.app-thumb--sm {
  width: 34px;
  height: 34px;
}

.app-thumb--md {
  width: 42px;
  height: 42px;
}

.app-thumb--wide {
  width: 72px;
  height: 72px;
}

.app-thumb--rounded {
  border-radius: var(--radius-sm);
}

.app-thumb--circle {
  border-radius: 50%;
}

.app-thumb img,
.app-thumb video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  padding: 0px;
  display: block;
}

.app-thumb--contain {
  background: #323232;
  padding: 7px;
}

.app-thumb--contain img,
.app-thumb--contain video {
  object-fit: contain;
}

.app-thumb__text {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--accent-bright);
  letter-spacing: 0.03em;
}

.app-thumb__icon {
  font-size: 16px;
}
</style>
