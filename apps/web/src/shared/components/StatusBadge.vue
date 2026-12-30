<script setup lang="ts">
withDefaults(
  defineProps<{
    tone?: 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'teal' | 'neutral';
    label: string;
    plain?: boolean;
  }>(),
  {
    tone: 'neutral',
    plain: false
  }
);
</script>

<template>
  <span class="status-badge" :class="[`status-badge--${tone}`, { 'status-badge--plain': plain }]">
    {{ label }}
  </span>
</template>

<style scoped>
.status-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 3px 11px;
  border-radius: var(--radius-pill);
  border: 1px solid transparent;
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
  text-transform: capitalize;
}

.status-badge--success {
  background: var(--accent-soft);
  border-color: var(--accent-border);
  color: var(--accent-bright);
}

.status-badge--warning {
  background: var(--warning-soft);
  border-color: var(--warning-border);
  color: var(--warning);
}

.status-badge--danger {
  background: var(--danger-soft);
  border-color: var(--danger-border);
  color: var(--danger);
}

.status-badge--info {
  background: var(--info-soft);
  border-color: var(--info-border);
  color: var(--info);
}

.status-badge--purple {
  background: rgba(168, 85, 247, 0.14);
  border-color: rgba(168, 85, 247, 0.35);
  color: #c084fc;
}

.status-badge--teal {
  background: rgba(20, 184, 166, 0.14);
  border-color: rgba(20, 184, 166, 0.35);
  color: #2dd4bf;
}

.status-badge--neutral {
  background: var(--surface-elevated);
  border-color: var(--border-subtle);
  color: var(--text-secondary);
}

.status-badge--plain {
  background: transparent;
  border-color: transparent;
  padding: 0;
  font-weight: 600;
}
</style>
