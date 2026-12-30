<script setup lang="ts">
export type KpiTone = 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'teal' | 'neutral';

export interface KpiCardItem {
  label: string;
  value: string | number;
  icon?: string;
  badge?: string;
  badgeIcon?: string;
  tone?: KpiTone;
}

defineProps<{
  items: KpiCardItem[];
}>();
</script>

<template>
  <div class="kpi-row" :class="{ 'is-compact': items.length >= 5 }" :style="{ '--kpi-cols': items.length || 3 }">
    <article v-for="item in items" :key="item.label" class="kpi-card">
      <span class="kpi-card__label">{{ item.label }}</span>
      <div class="kpi-card__bottom">
        <strong class="kpi-card__val">
          <i v-if="item.icon" :class="item.icon" class="kpi-card__icon" aria-hidden="true"></i>
          <span>{{ item.value }}</span>
        </strong>
        <span v-if="item.badge" class="kpi-badge" :class="`kpi-badge--${item.tone || 'success'}`">
          <i v-if="item.badgeIcon" :class="item.badgeIcon" class="kpi-badge__icon" aria-hidden="true"></i>
          <span>{{ item.badge }}</span>
        </span>
      </div>
    </article>
  </div>
</template>

<style scoped>
.kpi-row {
  display: grid;
  grid-template-columns: repeat(var(--kpi-cols, 3), minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 14px;
}

.kpi-row.is-compact {
  gap: 10px;
}

.kpi-row.is-compact .kpi-card {
  padding: 12px 13px;
  gap: 8px;
}

.kpi-row.is-compact .kpi-card:has(.kpi-badge) {
  padding-bottom: 36px;
}

.kpi-row.is-compact .kpi-card__val {
  font-size: 16.5px;
}

.kpi-row.is-compact .kpi-badge {
  right: 11px;
  bottom: 10px;
  padding: 2px 7px;
  font-size: 10px;
}

@media (max-width: 1180px) {
  .kpi-row.is-compact {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.kpi-card {
  position: relative;
  background: var(--grad-kpi-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  padding: 15px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.kpi-card:has(.kpi-badge--warning) {
  background: var(--grad-kpi-card-warning);
}

.kpi-card:has(.kpi-badge--danger) {
  background: var(--grad-kpi-card-danger);
}

.kpi-card:has(.kpi-badge--info) {
  background: var(--grad-kpi-card-info);
}

.kpi-card:has(.kpi-badge--purple) {
  background: var(--grad-kpi-card-purple);
}

.kpi-card:has(.kpi-badge--teal) {
  background: var(--grad-kpi-card-teal);
}

.kpi-card__label {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.kpi-card__bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.kpi-card__val {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--text-primary);
}

.kpi-card__icon {
  font-size: 16px;
  color: var(--text-secondary);
}

.kpi-badge {
  position: absolute;
  right: 14px;
  bottom: 14px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px;
  border-radius: var(--radius-pill);
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  color: var(--accent-bright);
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}

.kpi-badge--warning {
  background: var(--warning-soft);
  border-color: var(--warning-border);
  color: var(--warning);
}

.kpi-badge--danger {
  background: var(--danger-soft);
  border-color: var(--danger-border);
  color: var(--danger);
}

.kpi-badge--info {
  background: var(--info-soft);
  border-color: var(--info-border);
  color: var(--info);
}

.kpi-badge--purple {
  background: rgba(168, 85, 247, 0.14);
  border-color: rgba(168, 85, 247, 0.35);
  color: #c084fc;
}

.kpi-badge--teal {
  background: rgba(20, 184, 166, 0.14);
  border-color: rgba(20, 184, 166, 0.35);
  color: #2dd4bf;
}

.kpi-badge--neutral {
  background: var(--surface-elevated);
  border-color: var(--border-subtle);
  color: var(--text-secondary);
}

@media (max-width: 900px) {
  .kpi-row {
    grid-template-columns: 1fr;
  }
}
</style>
