<script setup lang="ts">
import { computed } from 'vue';
import type { Petspot } from '@tamansatwa/shared';
import AppThumb from '@/shared/components/AppThumb.vue';
import { getBrandCoverData, needsBrandCover } from './petspotBrandCover';

const props = withDefaults(
  defineProps<{
    spot: Partial<Petspot>;
    src?: string;
    size?: 'sm' | 'md' | 'card';
  }>(),
  {
    src: '',
    size: 'sm'
  }
);

const useBrandCover = computed(() => needsBrandCover(props.spot.image_url, props.spot));
const brand = computed(() => getBrandCoverData(props.spot));
</script>

<template>
  <div
    v-if="useBrandCover"
    class="ps-cms-brand-thumb"
    :class="`ps-cms-brand-thumb--${size}`"
    :style="{ background: brand.palette.bg }"
    :aria-label="spot.name || 'Pet Spot'"
  >
    <div
      class="ps-cms-brand-thumb__origami"
      :style="{ color: brand.palette.c1 }"
      v-html="brand.origamiSvg"
    ></div>
    <div
      v-if="size === 'card'"
      class="ps-cms-brand-thumb__wordmark"
      :style="{ fontFamily: brand.font }"
    >
      <span :style="{ color: brand.palette.c1 }">{{ brand.part1 }}</span>
      <template v-if="brand.part2">
        <br />
        <span :style="{ color: brand.palette.c2 }">{{ brand.part2 }}</span>
      </template>
    </div>
  </div>
  <AppThumb
    v-else-if="size !== 'card'"
    :src="src"
    :alt="spot.name || 'Pet Spot'"
    :size="size"
    fallback-icon="ri-store-2-line"
  />
  <img v-else :src="src" :alt="spot.name || 'Pet Spot'" class="ps-cms-brand-thumb__img" />
</template>

<style scoped>
.ps-cms-brand-thumb {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  overflow: hidden;
  flex-shrink: 0;
  border: 1px solid rgba(255, 255, 255, 0.08);
  user-select: none;
}

.ps-cms-brand-thumb--sm {
  width: 44px;
  height: 44px;
}

.ps-cms-brand-thumb--sm .ps-cms-brand-thumb__origami {
  width: 24px;
  height: 24px;
}

.ps-cms-brand-thumb--md {
  width: 56px;
  height: 56px;
  border-radius: 12px;
}

.ps-cms-brand-thumb--md .ps-cms-brand-thumb__origami {
  width: 30px;
  height: 30px;
}

.ps-cms-brand-thumb--card {
  width: 100%;
  height: 100%;
  padding: 12px;
  gap: 8px;
  border-radius: 12px;
}

.ps-cms-brand-thumb--card .ps-cms-brand-thumb__origami {
  width: 42px;
  height: 42px;
}

.ps-cms-brand-thumb__origami :deep(svg) {
  width: 100%;
  height: 100%;
  display: block;
}

.ps-cms-brand-thumb__wordmark {
  text-align: center;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.1;
  word-break: break-word;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ps-cms-brand-thumb__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
</style>
