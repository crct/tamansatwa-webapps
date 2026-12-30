import { ref } from 'vue';
import { defineStore } from 'pinia';

export type ThemeMode = 'dark' | 'light';
const STORAGE_KEY = 'tamansatwa_cms_theme';

export const useThemeStore = defineStore('theme', () => {
  const initial: ThemeMode =
    localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark';
  const mode = ref<ThemeMode>(initial);

  function applyDomTheme(next: ThemeMode): void {
    document.documentElement.setAttribute('data-theme', next);
  }

  function toggleTheme(): void {
    const next: ThemeMode = mode.value === 'dark' ? 'light' : 'dark';
    mode.value = next;
    localStorage.setItem(STORAGE_KEY, next);
    applyDomTheme(next);
  }

  applyDomTheme(mode.value);

  return { mode, toggleTheme };
});
