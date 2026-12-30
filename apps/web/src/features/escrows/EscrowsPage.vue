<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import {
  ESCROW_STATUSES,
  type CreateEscrowRequest,
  type Escrow,
  type EscrowStatus
} from '@tamansatwa/shared';
import {
  createEscrowApi,
  fetchEscrowSummaryApi,
  fetchEscrowsApi,
  updateEscrowStatusApi
} from '@/shared/api/cms.api';
import { downloadCsvFile } from '@/shared/utils/export-csv';
import { ApiClientError } from '@/shared/api/http-client';
import AppButton from '@/shared/components/AppButton.vue';
import AppKpiRow, { type KpiCardItem } from '@/shared/components/AppKpiRow.vue';
import AppPagination from '@/shared/components/AppPagination.vue';
import AppSelect from '@/shared/components/AppSelect.vue';
import AppShell from '@/shared/components/AppShell.vue';
import AppThumb from '@/shared/components/AppThumb.vue';
import StatusBadge from '@/shared/components/StatusBadge.vue';
import { formatDateTime, formatRupiah } from '@/shared/lib/format';
import { useAuthStore } from '@/shared/stores/auth.store';
import EscrowDetailPanel from './EscrowDetailPanel.vue';

const authStore = useAuthStore();
const queryClient = useQueryClient();
const route = useRoute();

const page = ref(1);
const searchQuery = ref('');
const statusFilter = ref<EscrowStatus | ''>('');
const modalMode = ref<'detail' | 'create' | null>(null);
const activeEscrow = ref<Escrow | null>(null);
const modalError = ref('');

watch(
  () => [route.query.status, route.query.code] as const,
  async ([qStatus, qCode]) => {
    if (typeof qStatus === 'string' && ESCROW_STATUSES.includes(qStatus as EscrowStatus)) {
      statusFilter.value = qStatus as EscrowStatus;
      page.value = 1;
    }
    if (typeof qCode === 'string' && qCode.trim()) {
      const cleanCode = qCode.trim();
      try {
        const res = await fetchEscrowsApi({ page: 1, page_size: 5, q: cleanCode });
        const found = res.items.find((x) => x.escrow_code === cleanCode || x.id === cleanCode);
        if (found) openDetail(found);
      } catch {
        // Ignore invalid code query
      }
    }
  },
  { immediate: true }
);

const canWrite = computed(() => authStore.hasPermission('escrows:write'));
const isExportingCsv = ref(false);

async function handleExportEscrowsCsv(): Promise<void> {
  isExportingCsv.value = true;
  try {
    const allItems: Escrow[] = [];
    let currentPage = 1;
    let totalPages = 1;
    while (currentPage <= totalPages && currentPage <= 20) {
      const res = await fetchEscrowsApi({
        page: currentPage,
        page_size: 100,
        q: searchQuery.value || undefined,
        status: statusFilter.value || undefined
      });
      allItems.push(...(res.items ?? []));
      totalPages = res.meta?.total_pages ?? 1;
      currentPage += 1;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile(
      `transaksi-rekber-${stamp}.csv`,
      [
        'Kode Rekber',
        'Tanggal',
        'Status',
        'Judul Iklan',
        'Penjual',
        'HP Penjual',
        'Rekening Penjual',
        'Pembeli',
        'HP Pembeli',
        'Nominal Deal',
        'Biaya Rekber',
        'Kode Unik',
        'Total Transfer',
        'Pencairan Penjual',
        'Metode Bayar',
        'No. Resi',
        'Tanggal Cair'
      ],
      allItems.map((e) => [
        e.escrow_code,
        e.created_at,
        e.status,
        e.ad_title,
        e.seller_name,
        e.seller_phone,
        e.seller_bank_info || '',
        e.buyer_name,
        e.buyer_phone,
        e.deal_amount,
        e.rekber_fee,
        e.unique_code,
        e.total_transfer,
        e.seller_payout,
        e.payment_method,
        e.tracking_number || '',
        e.disbursed_at || ''
      ])
    );
  } finally {
    isExportingCsv.value = false;
  }
}

const summaryQuery = useQuery({
  queryKey: ['escrows', 'summary'],
  queryFn: fetchEscrowSummaryApi
});

const escrowsQuery = useQuery({
  queryKey: computed(() => [
    'escrows',
    'list',
    { page: page.value, q: searchQuery.value, status: statusFilter.value }
  ]),
  queryFn: () =>
    fetchEscrowsApi({
      page: page.value,
      page_size: 15,
      q: searchQuery.value || undefined,
      status: statusFilter.value || undefined
    })
});

const updateMutation = useMutation({
  mutationFn: (payload: {
    id: string;
    status: EscrowStatus;
    tracking_number: string | null;
    admin_note: string;
  }) =>
    updateEscrowStatusApi(payload.id, {
      status: payload.status,
      tracking_number: payload.tracking_number,
      admin_note: payload.admin_note
    }),
  onSuccess: async (updated) => {
    activeEscrow.value = updated;
    await queryClient.invalidateQueries({ queryKey: ['escrows'] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  },
  onError: (err) => {
    modalError.value = err instanceof ApiClientError ? err.message : 'Gagal memperbarui rekber.';
  }
});

const createMutation = useMutation({
  mutationFn: (body: CreateEscrowRequest) => createEscrowApi(body),
  onSuccess: async () => {
    modalMode.value = null;
    await queryClient.invalidateQueries({ queryKey: ['escrows'] });
  },
  onError: (err) => {
    modalError.value = err instanceof ApiClientError ? err.message : 'Gagal membuat rekber.';
  }
});

function openDetail(item: Escrow): void {
  modalError.value = '';
  activeEscrow.value = item;
  modalMode.value = 'detail';
}

function openCreate(): void {
  modalError.value = '';
  activeEscrow.value = null;
  modalMode.value = 'create';
}

function resolveTone(status: EscrowStatus): 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'teal' | 'neutral' {
  if (status === 'pencairan_selesai') return 'success';
  if (status === 'komplain' || status === 'dibatalkan') return 'danger';
  if (status === 'pengiriman') return 'purple';
  if (status === 'penerimaan') return 'teal';
  if (status === 'pengajuan') return 'neutral';
  return 'warning';
}

const moneyKpiItems = computed<KpiCardItem[]>(() => {
  const s = summaryQuery.data.value;
  const items = escrowsQuery.data.value?.items ?? [];
  const selesaiCount = items.filter((e) => e.status === 'pencairan_selesai').length;
  const verifCount = s?.pending_verification_count ?? items.filter((e) => e.status === 'verifikasi_pembayaran').length;
  return [
    {
      label: 'Total Pendapatan',
      value: formatRupiah(s?.fee_earned ?? 0),
      badge: 'Fee Rekber',
      tone: 'success'
    },
    {
      label: 'Dana Rekber Tertahan (Escrow)',
      value: formatRupiah(s?.holding_amount ?? 0),
      badge: `${verifCount} cek bayar`,
      tone: 'warning'
    },
    {
      label: 'Total Dicairkan ke Penjual',
      value: formatRupiah(s?.disbursed_amount ?? 0),
      badge: `${selesaiCount} selesai`,
      tone: 'success'
    }
  ];
});

const statusKpiItems = computed<KpiCardItem[]>(() => {
  const s = summaryQuery.data.value;
  const items = escrowsQuery.data.value?.items ?? [];
  const total = escrowsQuery.data.value?.meta.total ?? items.length;
  const selesaiCount = items.filter((e) => e.status === 'pencairan_selesai').length;
  const pengajuanCount = items.filter((e) => e.status === 'pengajuan').length;
  const verifCount = s?.pending_verification_count ?? items.filter((e) => e.status === 'verifikasi_pembayaran').length;
  const shippingCount = items.filter((e) => e.status === 'pengiriman').length;
  const receiptCount = items.filter((e) => e.status === 'penerimaan').length;
  const disputeCount = s?.dispute_count ?? items.filter((e) => e.status === 'komplain').length;
  return [
    {
      label: 'Total Transaksi',
      value: `${total} Trx`,
      tone: 'neutral'
    },
    {
      label: 'Transaksi Selesai',
      value: `${selesaiCount} Trx`,
      badge: 'Selesai',
      tone: 'success'
    },
    {
      label: 'Pengajuan & Bayar',
      value: `${pengajuanCount + verifCount} Trx`,
      badge: `${verifCount} cek · ${pengajuanCount} baru`,
      tone: 'warning'
    },
    {
      label: 'Pengiriman',
      value: `${shippingCount} Trx`,
      badge: 'Pengiriman',
      tone: 'purple'
    },
    {
      label: 'Penerimaan',
      value: `${receiptCount} Trx`,
      badge: 'Penerimaan',
      tone: 'teal'
    },
    {
      label: 'Komplain',
      value: `${disputeCount} Trx`,
      badge: disputeCount > 0 ? 'Mediasi' : 'Aman',
      tone: disputeCount > 0 ? 'danger' : 'success'
    }
  ];
});
</script>

<template>
  <AppShell>
    <AppKpiRow :items="moneyKpiItems" />
    <AppKpiRow :items="statusKpiItems" />

    <section class="cms-card">
      <EscrowDetailPanel
        v-if="modalMode"
        :mode="modalMode"
        :escrow="activeEscrow"
        :can-write="canWrite"
        :is-loading="updateMutation.isPending.value || createMutation.isPending.value"
        :error-message="modalError"
        @close="modalMode = null"
        @update-status="(p) => updateMutation.mutate(p)"
        @create="(b) => createMutation.mutate(b)"
        @validation-error="(msg) => (modalError = msg)"
      />

      <template v-else>
      <div class="toolbar-row">
        <div class="cms-search-box search-grow">
          <i class="ri-search-line" aria-hidden="true"></i>
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari TRX-RKB, judul iklan, penjual, atau pembeli..."
            @input="page = 1"
          />
        </div>

        <div class="filter-sel">
          <AppSelect
            v-model="statusFilter"
            placeholder="Semua Tahap Rekber"
            :options="ESCROW_STATUSES"
            @change="page = 1"
          />
        </div>

        <AppButton
          variant="secondary"
          icon="ri-file-excel-2-line"
          :is-loading="isExportingCsv"
          @click="handleExportEscrowsCsv"
        >
          Export CSV
        </AppButton>

        <AppButton v-if="canWrite" icon="ri-add-line" @click="openCreate">
          New Rekber
        </AppButton>
      </div>

      <div v-if="escrowsQuery.isLoading.value" class="cms-state-box">Memuat data Rekber...</div>
      <div v-else-if="escrowsQuery.isError.value" class="cms-state-box">
        Gagal memuat transaksi Rekber.
      </div>
      <div
        v-else-if="escrowsQuery.data.value && escrowsQuery.data.value.items.length === 0"
        class="cms-state-box"
      >
        Belum ada transaksi Rekber yang cocok.
      </div>
      <div v-else-if="escrowsQuery.data.value" class="cms-table-wrap">
        <table class="cms-table">
          <thead>
            <tr>
              <th>Kode Rekber</th>
              <th>Iklan Satwa / Barang</th>
              <th>Penjual &rarr; Pembeli</th>
              <th>Nominal Transfer</th>
              <th>Tahap</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in escrowsQuery.data.value.items" :key="item.id">
              <td>
                <strong>{{ item.escrow_code }}</strong>
                <div class="sub-text">{{ formatDateTime(item.created_at) }}</div>
              </td>
              <td>
                <div class="row-media">
                  <AppThumb :src="item.ad_image_url" :alt="item.ad_title" fallback-icon="ri-shield-check-line" />
                  <div>
                    <strong>{{ item.ad_title }}</strong>
                    <div class="sub-text">
                      {{ item.payment_method }}
                      <span v-if="item.tracking_number"> &bull; Resi: {{ item.tracking_number }}</span>
                    </div>
                  </div>
                </div>
              </td>
              <td>
                <div><strong>{{ item.seller_name }}</strong></div>
                <div class="sub-text">&rarr; {{ item.buyer_name }}</div>
              </td>
              <td>
                <strong>{{ formatRupiah(item.total_transfer) }}</strong>
                <div class="sub-text sub-text--primary">Deal {{ formatRupiah(item.deal_amount) }}</div>
              </td>
              <td>
                <StatusBadge :tone="resolveTone(item.status)" :label="item.status" />
              </td>
              <td>
                <AppButton
                  variant="secondary"
                  icon="ri-eye-line"
                  @click="openDetail(item)"
                >
                  Detail
                </AppButton>
              </td>
            </tr>
          </tbody>
        </table>

        <AppPagination
          v-model:page="page"
          :total-pages="escrowsQuery.data.value.meta.total_pages"
          :total="escrowsQuery.data.value.meta.total"
          unit-label="transaksi rekber"
        />
      </div>
      </template>
    </section>
  </AppShell>
</template>

<style scoped>

.toolbar-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.search-grow {
  flex: 1;
  min-width: 220px;
}

.filter-sel {
  width: 210px;
}

.row-media {
  display: flex;
  align-items: center;
  gap: 15px;
}

.sub-text {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.sub-text--primary {
  color: var(--accent-bright);
  font-weight: 600;
}

</style>
