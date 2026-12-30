import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';
import 'remixicon/fonts/remixicon.css';
import './styles/tokens.css';
import './styles/base.css';

import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { VueQueryPlugin } from '@tanstack/vue-query';
import App from './App.vue';
import { router } from './router';
import { refreshSessionApi } from './shared/api/auth.api';
import { useAuthStore } from './shared/stores/auth.store';
import { useThemeStore } from './shared/stores/theme.store';

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);
app.use(VueQueryPlugin);

// Ensure persisted theme token attribute is applied on startup
useThemeStore();

async function bootstrap(): Promise<void> {
  const authStore = useAuthStore();
  if (authStore.session?.refresh_token) {
    try {
      const refreshed = await refreshSessionApi(authStore.session.refresh_token);
      authStore.setSession(refreshed);
    } catch {
      // Keep existing local session if API is temporarily unreachable; 401 handler handles expiry
    }
  }
  app.use(router);
  await router.isReady();
  app.mount('#app');
}

void bootstrap();
