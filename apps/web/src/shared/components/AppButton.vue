<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
    size?: 'sm' | 'md';
    type?: 'button' | 'submit' | 'reset';
    disabled?: boolean;
    isLoading?: boolean;
    icon?: string;
    ariaLabel?: string;
  }>(),
  {
    variant: 'primary',
    size: 'md',
    type: 'button',
    disabled: false,
    isLoading: false
  }
);
</script>

<template>
  <button
    :type="type"
    class="app-btn"
    :class="[`app-btn--${variant}`, `app-btn--${size}`]"
    :disabled="disabled || isLoading"
    :aria-label="ariaLabel"
  >
    <i v-if="isLoading" class="ri-loader-4-line app-btn__spin" aria-hidden="true"></i>
    <i v-else-if="icon" :class="icon" aria-hidden="true"></i>
    <slot />
  </button>
</template>

<style scoped>
.app-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: var(--radius-sm);
  border: 1px solid transparent;
  font-weight: 500;
  cursor: pointer;
  transition: opacity var(--transition-fast), background var(--transition-fast),
    border-color var(--transition-fast);
  white-space: nowrap;
}

.app-btn--md {
  height: 33px;
  padding: 0 13px;
  font-size: 12.5px;
}

.app-btn--sm {
  height: 28px;
  padding: 0 10px;
  font-size: 11.5px;
}

.app-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.app-btn--primary {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--text-on-accent);
  box-shadow: var(--accent-glow-cta);
}

.app-btn--primary:hover:not(:disabled) {
  background: var(--accent-hover);
}

.app-btn--secondary {
  background: var(--surface-elevated);
  border-color: var(--border-default);
  color: var(--text-primary);
}

.app-btn--secondary:hover:not(:disabled) {
  border-color: var(--border-strong);
}

.app-btn--danger {
  background: var(--danger-soft);
  border-color: var(--danger-border);
  color: var(--danger);
}

.app-btn--ghost {
  background: transparent;
  color: var(--text-secondary);
}

.app-btn__spin {
  animation: btn-spin 0.8s linear infinite;
}

@keyframes btn-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
