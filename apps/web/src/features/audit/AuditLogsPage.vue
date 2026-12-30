<script setup lang="ts">
import { computed, ref } from 'vue';
import { useQuery } from '@tanstack/vue-query';
import { fetchAuditLogsApi } from '@/shared/api/cms.api';
import AppButton from '@/shared/components/AppButton.vue';
import AppKpiRow, { type KpiCardItem } from '@/shared/components/AppKpiRow.vue';
import AppShell from '@/shared/components/AppShell.vue';
import { formatDateTime } from '@/shared/lib/format';

const page = ref(1);
const searchQuery = ref('');

const auditQuery = useQuery({
  queryKey: computed(() => ['audit', 'list', { page: page.value, q: searchQuery.value }]),
  queryFn: () =>
    fetchAuditLogsApi({
      page: page.value,
      page_size: 20,
      q: searchQuery.value || undefined
    })
});

const kpiItems = computed<KpiCardItem[]>(() => {
  const items = auditQuery.data.value?.items ?? [];
  const total = auditQuery.data.value?.meta.total ?? 0;
  const uniqueActors = new Set(items.map((i) => i.actor_email || 'storefront')).size;
  const uniqueResources = new Set(items.map((i) => i.resource_type)).size;
  return [
    { label: 'Total Log Tercatat', value: `${total} Entri`, badge: 'Audit' },
    { label: 'Aktor Aktif Halaman', value: `${uniqueActors} Akun`, badge: 'RBAC' },
    { label: 'Modul Terpantau', value: `${uniqueResources} Modul`, badge: 'Redacted' }
  ];
});
</script>

<template>
  <AppShell>
    <AppKpiRow :items="kpiItems" />

    <section class="cms-card">
      <div class="cms-toolbar">
        <div class="cms-search-box search-grow">
          <i class="ri-search-line" aria-hidden="true"></i>
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari aksi atau email aktor..."
            @input="page = 1"
          />
        </div>
      </div>

      <div v-if="auditQuery.isLoading.value" class="cms-state-box">Memuat audit log...</div>
      <div v-else-if="auditQuery.isError.value" class="cms-state-box">Gagal memuat audit log.</div>
      <div
        v-else-if="auditQuery.data.value && auditQuery.data.value.items.length === 0"
        class="cms-state-box"
      >
        Belum ada catatan audit.
      </div>
      <div v-else-if="auditQuery.data.value" class="cms-table-wrap">
        <table class="cms-table">
          <thead>
            <tr>
              <th>Waktu</th>
              <th>Aktor</th>
              <th>Aksi</th>
              <th>Resource</th>
              <th>Request ID</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="log in auditQuery.data.value.items" :key="log.id">
              <td>{{ formatDateTime(log.created_at) }}</td>
              <td>{{ log.actor_email ?? 'Storefront Customer' }}</td>
              <td><strong>{{ log.action }}</strong></td>
              <td>{{ log.resource_type }} ({{ log.resource_id ?? '-' }})</td>
              <td class="mono-text">{{ log.request_id ?? '-' }}</td>
            </tr>
          </tbody>
        </table>

        <div class="cms-pagination">
          <span>Total {{ auditQuery.data.value.meta.total }} entri</span>
          <div class="row-actions">
            <AppButton variant="secondary" :disabled="page <= 1" @click="page -= 1">Sebelumnya</AppButton>
            <AppButton
              variant="secondary"
              :disabled="page >= auditQuery.data.value.meta.total_pages"
              @click="page += 1"
            >
              Berikutnya
            </AppButton>
          </div>
        </div>
      </div>
    </section>
  </AppShell>
</template>

<style scoped>
.search-grow {
  flex: 1;
  min-width: 240px;
}

.mono-text {
  font-size: 12px;
  color: var(--text-secondary);
}

.row-actions {
  display: flex;
  gap: var(--space-2);
}
</style>
