<script setup lang="ts">
const emit = defineEmits<{
  close: [];
}>();
</script>

<template>
  <div class="nx-promo">
    <div class="nx-promo__top">
      <div class="nx-promo__title-row">
        <span class="nx-promo__spark"><i class="ri-sparkling-2-fill" aria-hidden="true"></i></span>
        <strong>TAMANSATWA!</strong>
      </div>
      <button
        type="button"
        class="nx-promo__close"
        aria-label="Tutup kartu info"
        @click="emit('close')"
      >
        <i class="ri-close-circle-line" aria-hidden="true"></i>
      </button>
    </div>
    <p class="nx-promo__desc">
      Content Management System TamanSatwa Online &amp; Toko
    </p>
    <div class="nx-promo__actions">
      <a
        href="http://127.0.0.1:5500/apps/storefront/toko.html"
        target="_blank"
        rel="noreferrer"
        class="nx-promo__cta"
      >
        <i class="ri-store-2-fill" aria-hidden="true"></i>
        <span>Storefront</span>
      </a>
      <a href="/v1/docs" target="_blank" rel="noreferrer" class="nx-promo__link">OpenAPI</a>
    </div>
  </div>
</template>

<style scoped>
.nx-promo {
  flex-shrink: 0;
  background: var(--grad-promo-card);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-lg);
  padding: 13px;
}

.nx-promo__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}

.nx-promo__title-row {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12.5px;
}

.nx-promo__spark {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--accent);
  color: var(--text-on-accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
}

.nx-promo__close {
  background: transparent;
  border: 0;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 0;
  font-size: 15px;
}

.nx-promo__desc {
  margin: 0 0 12px;
  font-size: 11px;
  line-height: 1.45;
  color: var(--text-secondary);
}

.nx-promo__actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.nx-promo__cta {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 11px;
  border-radius: var(--radius-pill);
  background: var(--accent);
  color: var(--text-on-accent);
  font-size: 11px;
  font-weight: 600;
}

.nx-promo__link {
  font-size: 11px;
  color: var(--text-primary);
  font-weight: 500;
  padding: 0 5px;
}
</style>
