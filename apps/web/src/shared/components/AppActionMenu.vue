<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref } from 'vue';

export interface ActionMenuItem {
  key: string;
  label: string;
  icon?: string;
  tone?: 'default' | 'success' | 'danger';
}

const props = withDefaults(
  defineProps<{
    items: ActionMenuItem[];
    label?: string;
  }>(),
  {
    label: 'Aksi lainnya',
  }
);

const emit = defineEmits<{
  (e: 'select', key: string): void;
}>();

const open = ref(false);
const triggerRef = ref<HTMLButtonElement | null>(null);
const menuRef = ref<HTMLDivElement | null>(null);
const menuStyle = ref<{ top: string; left: string }>({ top: '0px', left: '0px' });

function close() {
  open.value = false;
  window.removeEventListener('mousedown', onOutsideClick);
  window.removeEventListener('keydown', onKeydown);
  window.removeEventListener('scroll', close, true);
  window.removeEventListener('resize', close);
}

function onOutsideClick(event: MouseEvent) {
  const target = event.target as Node | null;
  if (
    target &&
    (triggerRef.value?.contains(target) || menuRef.value?.contains(target))
  ) {
    return;
  }
  close();
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    close();
  }
}

async function toggle() {
  if (open.value) {
    close();
    return;
  }
  open.value = true;
  await nextTick();
  const trigger = triggerRef.value;
  const menu = menuRef.value;
  if (!trigger || !menu) return;

  const rect = trigger.getBoundingClientRect();
  const menuRect = menu.getBoundingClientRect();
  const gap = 6;
  const openUpward =
    rect.bottom + gap + menuRect.height > window.innerHeight - 12 &&
    rect.top - gap - menuRect.height > 12;

  const top = openUpward
    ? rect.top - gap - menuRect.height
    : rect.bottom + gap;
  const left = Math.max(
    12,
    Math.min(rect.right - menuRect.width, window.innerWidth - menuRect.width - 12)
  );

  menuStyle.value = {
    top: `${Math.round(top)}px`,
    left: `${Math.round(left)}px`,
  };

  window.addEventListener('mousedown', onOutsideClick);
  window.addEventListener('keydown', onKeydown);
  window.addEventListener('scroll', close, true);
  window.addEventListener('resize', close);
}

function handleSelect(key: string) {
  close();
  emit('select', key);
}

onBeforeUnmount(() => {
  close();
});
</script>

<template>
  <button
    v-if="props.items.length"
    ref="triggerRef"
    type="button"
    class="action-menu-trigger"
    :class="{ 'action-menu-trigger--open': open }"
    :aria-label="props.label"
    :aria-expanded="open"
    aria-haspopup="menu"
    @click.stop="toggle"
  >
    <i class="ri-more-2-fill" aria-hidden="true" />
  </button>

  <Teleport to="body">
    <div
      v-if="open"
      ref="menuRef"
      class="action-menu-popover"
      role="menu"
      :style="menuStyle"
    >
      <button
        v-for="item in props.items"
        :key="item.key"
        type="button"
        role="menuitem"
        class="action-menu-item"
        :class="`action-menu-item--${item.tone || 'default'}`"
        @click.stop="handleSelect(item.key)"
      >
        <i v-if="item.icon" :class="item.icon" aria-hidden="true" />
        <span>{{ item.label }}</span>
      </button>
    </div>
  </Teleport>
</template>

<style scoped>
.action-menu-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  border: 1px solid var(--border-default);
  background: var(--bg-surface);
  color: var(--text-secondary);
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.action-menu-trigger:hover,
.action-menu-trigger--open {
  background: var(--bg-elevated);
  border-color: var(--border-strong, var(--border-default));
  color: var(--text-primary);
}

.action-menu-trigger i {
  font-size: 1rem;
  line-height: 1;
}

.action-menu-popover {
  position: fixed;
  z-index: 90;
  min-width: 158px;
  padding: 5px;
  border-radius: 12px;
  border: 1px solid var(--border-default);
  background: var(--bg-elevated, #181a1f);
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.42);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.action-menu-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--text-primary);
  font-size: 0.82rem;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.14s ease, color 0.14s ease;
}

.action-menu-item i {
  font-size: 0.95rem;
  line-height: 1;
}

.action-menu-item:hover {
  background: rgba(255, 255, 255, 0.06);
}

.action-menu-item--success {
  color: #34d399;
}

.action-menu-item--success:hover {
  background: rgba(52, 211, 153, 0.12);
}

.action-menu-item--danger {
  color: #f87171;
}

.action-menu-item--danger:hover {
  background: rgba(248, 113, 113, 0.12);
}
</style>
