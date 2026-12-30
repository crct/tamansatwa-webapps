<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useQuery } from '@tanstack/vue-query';
import { fetchActiveUsersStatsApi } from '@/shared/api/cms.api';

const router = useRouter();

const activeUsersQuery = useQuery({
  queryKey: ['dashboard', 'active-users'],
  queryFn: fetchActiveUsersStatsApi,
  refetchInterval: 10_000
});

const stats = computed(() => activeUsersQuery.data.value);
const onlineNow = computed(() => stats.value?.online_now ?? 0);
const loggedInNow = computed(() => stats.value?.logged_in_now ?? 0);
const guestNow = computed(() => stats.value?.guest_now ?? 0);
const sessionsToday = computed(() => stats.value?.sessions_today ?? 0);
const newUsers7d = computed(() => stats.value?.new_users_7d ?? 0);
const verifiedUsers = computed(() => stats.value?.verified_users ?? 0);
const totalUsers = computed(() => Math.max(1, stats.value?.total_users ?? 1));

const cityRows = computed(() => {
  const list = stats.value?.top_cities ?? [];
  const max = Math.max(1, ...list.map((c) => c.count));
  return list.map((c) => ({
    ...c,
    widthPct: Math.max(14, Math.round((c.count / max) * 100))
  }));
});

const verifiedPct = computed(() => Math.round((verifiedUsers.value / totalUsers.value) * 100));
</script>

<template>
  <section class="cms-card rail-active-users">
    <div class="rau-top">
      <div class="rau-head">
        <div class="rau-title-wrap">
          <strong>Active Users</strong>
          <span class="rau-sub">Storefront &amp; Member</span>
        </div>
        <span class="rau-live-badge" title="Update otomatis setiap 10 detik">
          <span class="rau-live-dot" aria-hidden="true"></span>
          LIVE
        </span>
      </div>

      <div class="rau-hero">
        <div class="rau-hero__main">
          <strong>{{ onlineNow }}</strong>
          <span>Online saat ini</span>
        </div>
        <div class="rau-hero__meta">
          <span>{{ loggedInNow }} member</span>
          <span>{{ guestNow }} tamu</span>
        </div>
      </div>

      <div class="rau-mini-grid">
        <div class="rau-mini-box">
          <span>Sesi Hari Ini</span>
          <strong>{{ sessionsToday.toLocaleString('id-ID') }}</strong>
        </div>
        <div class="rau-mini-box">
          <span>User Baru (7h)</span>
          <strong>+{{ newUsers7d }}</strong>
        </div>
        <div class="rau-mini-box">
          <span>Total User</span>
          <strong>{{ (stats?.total_users ?? 0).toLocaleString('id-ID') }}</strong>
        </div>
        <div class="rau-mini-box">
          <span>Terverifikasi</span>
          <strong>{{ verifiedUsers }} ({{ verifiedPct }}%)</strong>
        </div>
      </div>
    </div>

    <div class="rau-bottom">
      <div class="rau-list-block">
        <span class="rau-section-label">Sebaran Kota User</span>
        <div v-if="cityRows.length" class="rau-city-list">
          <div v-for="c in cityRows" :key="c.city" class="rau-city-row">
            <div class="rau-city-top">
              <span>{{ c.city }}</span>
              <strong>{{ c.count }}</strong>
            </div>
            <div class="rau-city-track">
              <div class="rau-city-fill" :style="{ width: `${c.widthPct}%` }"></div>
            </div>
          </div>
        </div>
        <div v-else class="rau-empty-box">Belum ada data kota user.</div>
      </div>
    </div>

    <button type="button" class="rail-view-all rau-footer-btn" @click="router.push('/users')">
      <span>Kelola Pengguna</span>
      <i class="ri-arrow-right-up-line" aria-hidden="true"></i>
    </button>
  </section>
</template>

<style scoped>
.rail-active-users {
  flex: 1 1 auto;
  padding: 15px;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  gap: 14px;
  min-height: 240px;
}

.rau-top,
.rau-bottom {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.rau-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.rau-title-wrap strong {
  display: block;
  font-size: 12.5px;
  color: var(--text-primary);
}

.rau-sub {
  display: block;
  font-size: 10.5px;
  color: var(--text-tertiary);
}

.rau-live-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  color: var(--accent);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.rau-live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 0 0 rgba(46, 184, 114, 0.55);
  animation: rauPulse 1.8s infinite;
}

@keyframes rauPulse {
  0% {
    box-shadow: 0 0 0 0 rgba(46, 184, 114, 0.55);
  }
  70% {
    box-shadow: 0 0 0 6px rgba(46, 184, 114, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(46, 184, 114, 0);
  }
}

.rau-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 8px;
}

.rau-hero__main strong {
  font-size: 24px;
  line-height: 1;
  font-weight: 700;
  color: var(--text-primary);
  margin-right: 6px;
}

.rau-hero__main span {
  font-size: 11px;
  color: var(--text-secondary);
}

.rau-hero__meta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  font-size: 10.5px;
  color: var(--text-secondary);
  line-height: 1.35;
}

.rau-mini-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.rau-mini-box {
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border-subtle);
}

.rau-mini-box span {
  display: block;
  font-size: 10px;
  color: var(--text-secondary);
}

.rau-mini-box strong {
  display: block;
  margin-top: 2px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-primary);
}

.rau-list-block {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.rau-section-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
}

.rau-city-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.rau-city-row {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.rau-city-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--text-secondary);
}

.rau-city-top strong {
  color: var(--text-primary);
  font-weight: 600;
}

.rau-city-track {
  height: 2px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  overflow: hidden;
}

.rau-city-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--accent);
}

.rau-empty-box {
  font-size: 11px;
  color: var(--text-tertiary);
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  background: rgba(255, 255, 255, 0.02);
  border: 1px dashed var(--border-subtle);
}

.rau-footer-btn {
  margin-top: auto;
}

.rail-view-all {
  width: 100%;
  height: 31px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--surface-elevated);
  color: var(--text-primary);
  font-size: 11.5px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
}
</style>
