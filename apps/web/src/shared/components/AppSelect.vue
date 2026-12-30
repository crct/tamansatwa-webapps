<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

export interface SelectOptionItem {
  value: string | number;
  label: string;
}

const props = withDefaults(
  defineProps<{
    modelValue: string | number;
    options: ReadonlyArray<string | SelectOptionItem>;
    placeholder?: string;
    size?: 'sm' | 'md';
    ariaLabel?: string;
    disabled?: boolean;
  }>(),
  {
    placeholder: '',
    size: 'md',
    ariaLabel: undefined,
    disabled: false
  }
);

const emit = defineEmits<{
  'update:modelValue': [value: string | number];
  change: [value: string | number];
}>();

const rootRef = ref<HTMLElement | null>(null);
const triggerRef = ref<HTMLButtonElement | null>(null);
const isOpen = ref(false);
const menuStyle = ref<Record<string, string>>({});

const normalizedOptions = computed<SelectOptionItem[]>(() => {
  const list: SelectOptionItem[] = [];
  if (props.placeholder) {
    list.push({ value: '', label: props.placeholder });
  }
  for (const item of props.options) {
    if (typeof item === 'string') {
      list.push({ value: item, label: item });
    } else {
      list.push(item);
    }
  }
  return list;
});

const selectedLabel = computed(() => {
  const found = normalizedOptions.value.find((opt) => opt.value === props.modelValue);
  if (found) return found.label;
  return props.placeholder || String(props.modelValue ?? '');
});

function updatePosition(): void {
  const el = triggerRef.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const spaceBelow = window.innerHeight - rect.bottom;
  const openUpward = spaceBelow < 220 && rect.top > spaceBelow;
  menuStyle.value = {
    left: `${rect.left}px`,
    minWidth: `${rect.width}px`,
    ...(openUpward
      ? { bottom: `${window.innerHeight - rect.top + 6}px` }
      : { top: `${rect.bottom + 6}px` })
  };
}

function toggleMenu(): void {
  if (props.disabled) return;
  if (!isOpen.value) {
    updatePosition();
    isOpen.value = true;
  } else {
    isOpen.value = false;
  }
}

function selectOption(val: string | number): void {
  emit('update:modelValue', val);
  emit('change', val);
  isOpen.value = false;
}

function handleOutsideClick(event: MouseEvent): void {
  if (!isOpen.value) return;
  const target = event.target as Node | null;
  if (rootRef.value && target && !rootRef.value.contains(target)) {
    const menuEl = document.querySelector('.app-select-menu[data-open="true"]');
    if (menuEl && menuEl.contains(target)) return;
    isOpen.value = false;
  }
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && isOpen.value) {
    isOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleOutsideClick);
  document.addEventListener('keydown', handleKeydown);
  window.addEventListener('resize', updatePosition);
  window.addEventListener('scroll', updatePosition, true);
});

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleOutsideClick);
  document.removeEventListener('keydown', handleKeydown);
  window.removeEventListener('resize', updatePosition);
  window.removeEventListener('scroll', updatePosition, true);
});
</script>

<template>
  <div ref="rootRef" class="app-select">
    <button
      ref="triggerRef"
      type="button"
      class="app-select__trigger"
      :class="[`app-select__trigger--${size}`, { 'is-open': isOpen }]"
      :aria-label="ariaLabel"
      :aria-expanded="isOpen"
      :disabled="disabled"
      @click="toggleMenu"
    >
      <span class="app-select__label">{{ selectedLabel }}</span>
      <i class="ri-arrow-down-s-line app-select__chevron" aria-hidden="true"></i>
    </button>

    <Teleport to="body">
      <div
        v-if="isOpen"
        class="app-select-menu"
        data-open="true"
        role="listbox"
        :style="menuStyle"
      >
        <button
          v-for="opt in normalizedOptions"
          :key="String(opt.value)"
          type="button"
          role="option"
          class="app-select-menu__item"
          :class="{ 'is-selected': opt.value === modelValue }"
          :aria-selected="opt.value === modelValue"
          @click="selectOption(opt.value)"
        >
          <span>{{ opt.label }}</span>
          <i v-if="opt.value === modelValue" class="ri-check-line" aria-hidden="true"></i>
        </button>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.app-select {
  position: relative;
  display: inline-block;
  width: 100%;
}

.app-select__trigger {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  background: var(--surface-elevated);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  cursor: pointer;
  text-align: left;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast), background var(--transition-fast);
}

.app-select__trigger--md {
  height: 34px;
  padding: 0 12px 0 13px;
  font-size: 12.5px;
}

.app-select__trigger--sm {
  height: 30px;
  padding: 0 10px 0 12px;
  font-size: 11.5px;
}

.app-select__trigger:hover:not(:disabled) {
  border-color: var(--border-strong);
  background: var(--surface-card-hover);
}

.app-select__trigger.is-open {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.app-select__label {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.app-select__chevron {
  font-size: 16px;
  color: var(--text-secondary);
  flex-shrink: 0;
  transition: transform var(--transition-fast);
}

.app-select__trigger.is-open .app-select__chevron {
  transform: rotate(180deg);
  color: var(--accent-bright);
}
</style>

<style>
.app-select-menu {
  position: fixed;
  z-index: 1400;
  max-height: 260px;
  overflow-y: auto;
  padding: 5px;
  background: var(--surface-elevated);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: 2px;
  scrollbar-width: thin;
  scrollbar-color: var(--border-strong) transparent;
}

.app-select-menu__item {
  width: 100%;
  border: 0;
  background: transparent;
  color: var(--text-secondary);
  font-family: var(--font-family-base);
  font-size: 12.5px;
  padding: 7px 10px;
  border-radius: var(--radius-xs);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  text-align: left;
  cursor: pointer;
  transition: background var(--transition-fast), color var(--transition-fast);
}

.app-select-menu__item:hover {
  background: var(--surface-card-hover);
  color: var(--text-primary);
}

.app-select-menu__item.is-selected {
  background: var(--accent-soft);
  color: var(--accent-bright);
  font-weight: 600;
}
</style>
