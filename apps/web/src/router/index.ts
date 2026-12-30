import { createRouter, createWebHistory } from 'vue-router';
import type { PermissionCode } from '@tamansatwa/shared';
import { useAuthStore } from '@/shared/stores/auth.store';

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean;
    permission?: PermissionCode;
  }
}

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      redirect: '/dashboard'
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/features/auth/LoginPage.vue')
    },
    {
      path: '/forbidden',
      name: 'forbidden',
      meta: { requiresAuth: true },
      component: () => import('@/features/auth/ForbiddenPage.vue')
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      meta: { requiresAuth: true, permission: 'dashboard:read' },
      component: () => import('@/features/dashboard/DashboardPage.vue')
    },
    {
      path: '/products',
      name: 'products',
      meta: { requiresAuth: true, permission: 'products:read' },
      component: () => import('@/features/products/ProductsPage.vue')
    },
    {
      path: '/orders',
      name: 'orders',
      meta: { requiresAuth: true, permission: 'orders:read' },
      component: () => import('@/features/orders/OrdersPage.vue')
    },
    {
      path: '/listings',
      name: 'listings',
      meta: { requiresAuth: true, permission: 'listings:read' },
      component: () => import('@/features/listings/ListingsPage.vue')
    },
    {
      path: '/escrows',
      name: 'escrows',
      meta: { requiresAuth: true, permission: 'escrows:read' },
      component: () => import('@/features/escrows/EscrowsPage.vue')
    },
    {
      path: '/petspots',
      name: 'petspots',
      meta: { requiresAuth: true, permission: 'petspots:read' },
      component: () => import('@/features/petspots/PetspotsPage.vue')
    },
    {
      path: '/events',
      name: 'events',
      meta: { requiresAuth: true, permission: 'events:read' },
      component: () => import('@/features/events/EventsPage.vue')
    },
    {
      path: '/articles',
      name: 'articles',
      meta: { requiresAuth: true, permission: 'events:read' },
      component: () => import('@/features/articles/ArticlesPage.vue')
    },
    {
      path: '/media',
      name: 'media',
      meta: { requiresAuth: true, permission: 'events:read' },
      component: () => import('@/features/media/MediaLibraryPage.vue')
    },
    {
      path: '/users',
      name: 'users',
      meta: { requiresAuth: true, permission: 'users:read' },
      component: () => import('@/features/users/UsersPage.vue')
    },
    {
      path: '/categories',
      name: 'categories',
      meta: { requiresAuth: true, permission: 'categories:read' },
      component: () => import('@/features/categories/CategoriesPage.vue')
    },
    {
      path: '/banners',
      name: 'banners',
      meta: { requiresAuth: true, permission: 'banners:read' },
      component: () => import('@/features/banners/BannersPage.vue')
    },
    {
      path: '/notifications',
      name: 'notifications',
      meta: { requiresAuth: true, permission: 'notifications:read' },
      component: () => import('@/features/notifications/NotificationsPage.vue')
    },
    {
      path: '/reports',
      name: 'reports',
      meta: { requiresAuth: true, permission: 'reports:read' },
      component: () => import('@/features/reports/ReportsPage.vue')
    },
    {
      path: '/chats',
      name: 'chats',
      meta: { requiresAuth: true, permission: 'chats:read' },
      component: () => import('@/features/chats/ChatsPage.vue')
    },
    {
      path: '/settings',
      name: 'settings',
      meta: { requiresAuth: true, permission: 'settings:read' },
      component: () => import('@/features/settings/SettingsPage.vue')
    },
    {
      path: '/audit-logs',
      name: 'audit-logs',
      meta: { requiresAuth: true, permission: 'audit:read' },
      component: () => import('@/features/audit/AuditLogsPage.vue')
    }
  ]
});

router.beforeEach((to) => {
  const authStore = useAuthStore();
  if (to.name === 'login' && authStore.isAuthenticated) {
    return { path: '/dashboard' };
  }
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return { path: '/login' };
  }
  if (to.meta.permission && !authStore.hasPermission(to.meta.permission)) {
    return { path: '/forbidden' };
  }
  return true;
});
