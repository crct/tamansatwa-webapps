<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { sanitizeRichHtml } from '@/shared/utils/sanitize-html';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import {
  REPORT_KINDS,
  REPORT_STATUSES,
  type ReportKind,
  type ReportStatus,
  type SupportReport
} from '@tamansatwa/shared';
import { fetchReportsApi, updateReportApi } from '@/shared/api/cms.api';
import { ApiClientError } from '@/shared/api/http-client';
import AppButton from '@/shared/components/AppButton.vue';
import AppKpiRow, { type KpiCardItem } from '@/shared/components/AppKpiRow.vue';
import AppPagination from '@/shared/components/AppPagination.vue';
import AppSelect from '@/shared/components/AppSelect.vue';
import AppShell from '@/shared/components/AppShell.vue';
import AppSimpleEditor from '@/shared/components/AppSimpleEditor.vue';
import StatusBadge from '@/shared/components/StatusBadge.vue';
import { formatDateTime } from '@/shared/lib/format';
import { useAuthStore } from '@/shared/stores/auth.store';

const authStore = useAuthStore();
const queryClient = useQueryClient();

const page = ref(1);
const searchQuery = ref('');
const kindFilter = ref<ReportKind | ''>('');
const statusFilter = ref<ReportStatus | ''>('');
const selectedReport = ref<SupportReport | null>(null);
const actionError = ref('');
const actionSuccess = ref('');

const followUpForm = reactive({
  status: 'in_progress' as ReportStatus,
  admin_reply: ''
});

const canWrite = computed(() => authStore.hasPermission('reports:write'));

const reportsQuery = useQuery({
  queryKey: computed(() => [
    'reports',
    'cms',
    { page: page.value, q: searchQuery.value, kind: kindFilter.value, status: statusFilter.value }
  ]),
  queryFn: () =>
    fetchReportsApi({
      page: page.value,
      page_size: 15,
      q: searchQuery.value || undefined,
      kind: kindFilter.value || undefined,
      status: statusFilter.value || undefined
    })
});

watch(
  selectedReport,
  (item) => {
    if (item) {
      followUpForm.status = item.status;
      followUpForm.admin_reply = item.admin_reply || '';
      actionError.value = '';
      actionSuccess.value = '';
    }
  },
  { immediate: true }
);

const updateMutation = useMutation({
  mutationFn: (payload: { id: string; status: ReportStatus; admin_reply: string }) =>
    updateReportApi(payload.id, { status: payload.status, admin_reply: payload.admin_reply }),
  onSuccess: async (updated) => {
    selectedReport.value = updated;
    actionError.value = '';
    actionSuccess.value = 'Tindak lanjut laporan berhasil disimpan.';
    await queryClient.invalidateQueries({ queryKey: ['reports'] });
  },
  onError: (err) => {
    actionSuccess.value = '';
    actionError.value = err instanceof ApiClientError ? err.message : 'Gagal memperbarui tiket.';
  }
});

function openDetail(item: SupportReport): void {
  selectedReport.value = item;
}

function submitFollowUp(): void {
  if (!selectedReport.value) return;
  actionError.value = '';
  actionSuccess.value = '';
  updateMutation.mutate({
    id: selectedReport.value.id,
    status: followUpForm.status,
    admin_reply: followUpForm.admin_reply
  });
}

function kindLabel(kind: ReportKind): string {
  return kind === 'listing_report' ? 'Laporan Konten / Iklan' : 'Pesan Bantuan CS';
}

function statusLabel(status: ReportStatus): string {
  const map: Record<ReportStatus, string> = {
    open: 'Terbuka',
    in_progress: 'Diproses',
    resolved: 'Selesai',
    dismissed: 'Ditolak'
  };
  return map[status] ?? status;
}

function statusTone(status: ReportStatus): 'success' | 'danger' | 'warning' {
  if (status === 'resolved') return 'success';
  if (status === 'dismissed') return 'danger';
  return 'warning';
}

function formatWaHref(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

const STOREFRONT_BASE = 'http://127.0.0.1:5500/apps/storefront/';

function resolveReportedLink(rpt: SupportReport): { href: string; label: string } | null {
  const ref = (rpt.target_ref || '').trim();
  if (!ref) return null;
  if (/^https?:\/\//i.test(ref)) {
    return { href: ref, label: ref };
  }
  if (ref.includes('.html')) {
    const cleaned = ref.replace(/^\/?(apps\/storefront\/)?/, '');
    return { href: `${STOREFRONT_BASE}${cleaned}`, label: cleaned };
  }
  const subj = (rpt.subject || '').toLowerCase();
  let page = '';
  if (subj.startsWith('[produk]') || ref.startsWith('prd-')) {
    page = `produk-detail.html?id=${encodeURIComponent(ref)}`;
  } else if (subj.startsWith('[event]') || ref.startsWith('ev-')) {
    page = `event-detail.html?id=${encodeURIComponent(ref)}`;
  } else if (subj.startsWith('[pet spot]') || ref.startsWith('ps-')) {
    page = `petspot-detail.html?id=${encodeURIComponent(ref)}`;
  } else if (ref.startsWith('cht-')) {
    page = `chat-detail.html?id=${encodeURIComponent(ref)}`;
  } else if (subj.startsWith('[iklan]') || ref.startsWith('lst-') || rpt.kind === 'listing_report') {
    page = `iklan-detail.html?id=${encodeURIComponent(ref)}`;
  }
  if (!page) return null;
  return { href: `${STOREFRONT_BASE}${page}`, label: page };
}

const kpiItems = computed<KpiCardItem[]>(() => {
  const items = reportsQuery.data.value?.items ?? [];
  const total = reportsQuery.data.value?.meta.total ?? 0;
  const openCount = items.filter((r) => r.status === 'open' || r.status === 'in_progress').length;
  const resolvedCount = items.filter((r) => r.status === 'resolved').length;
  return [
    { label: 'Total Tiket & Laporan', value: `${total} Tiket`, badge: 'Support' },
    { label: 'Menunggu Tindak Lanjut', value: `${openCount} Terbuka`, badge: 'Open', tone: 'warning' },
    { label: 'Selesai Ditangani', value: `${resolvedCount} Selesai`, badge: 'Resolved', tone: 'success' }
  ];
});
</script>

<template>
  <AppShell>
    <AppKpiRow :items="kpiItems" />

    <section class="cms-card">
      <div v-if="selectedReport" class="inline-banner-panel">
        <div class="inline-topbar">
          <AppButton variant="secondary" icon="ri-arrow-left-line" @click="selectedReport = null">
            Kembali ke Daftar Laporan
          </AppButton>
          <div class="row-actions">
            <StatusBadge :tone="statusTone(selectedReport.status)" :label="statusLabel(selectedReport.status)" />
          </div>
        </div>

        <div class="banner-detail-split">
          <div class="banner-detail-main">
            <div class="banner-hero-card">
              <div class="report-hero-icon">
                <i
                  :class="selectedReport.kind === 'listing_report' ? 'ri-flag-line' : 'ri-customer-service-2-line'"
                  aria-hidden="true"
                ></i>
              </div>
              <div class="banner-hero-info">
                <div class="banner-hero-top">
                  <h2 class="banner-hero-title">{{ selectedReport.subject }}</h2>
                  <StatusBadge :tone="statusTone(selectedReport.status)" :label="statusLabel(selectedReport.status)" />
                </div>
                <div class="banner-hero-meta">
                  <span class="sub-text">
                    {{ selectedReport.ticket_code }} &middot; {{ kindLabel(selectedReport.kind) }} &middot;
                    {{ formatDateTime(selectedReport.created_at) }}
                  </span>
                </div>
              </div>
            </div>

            <div class="info-box">
              <span class="box-label">Informasi Detail Laporan</span>
              <div class="banner-specs-grid">
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-hashtag" aria-hidden="true"></i> Kode Tiket</span>
                  <strong>{{ selectedReport.ticket_code }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-price-tag-3-line" aria-hidden="true"></i> Jenis Laporan</span>
                  <strong>{{ kindLabel(selectedReport.kind) }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-user-line" aria-hidden="true"></i> Nama Pelapor</span>
                  <strong>{{ selectedReport.reporter_name }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-whatsapp-line" aria-hidden="true"></i> WhatsApp / Telepon</span>
                  <a
                    v-if="formatWaHref(selectedReport.reporter_phone)"
                    :href="formatWaHref(selectedReport.reporter_phone)"
                    target="_blank"
                    rel="noreferrer"
                    class="cta-link"
                  >
                    {{ selectedReport.reporter_phone }} <i class="ri-external-link-line" aria-hidden="true"></i>
                  </a>
                  <strong v-else>{{ selectedReport.reporter_phone }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-links-line" aria-hidden="true"></i> Link yang Dilaporkan</span>
                  <a
                    v-if="resolveReportedLink(selectedReport)"
                    :href="resolveReportedLink(selectedReport)!.href"
                    target="_blank"
                    rel="noreferrer"
                    class="cta-link"
                  >
                    {{ resolveReportedLink(selectedReport)!.label }} <i class="ri-external-link-line" aria-hidden="true"></i>
                  </a>
                  <strong v-else>{{ selectedReport.target_ref || '-' }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-time-line" aria-hidden="true"></i> Waktu Masuk</span>
                  <strong>{{ formatDateTime(selectedReport.created_at) }}</strong>
                </div>
              </div>
            </div>

            <div class="info-box">
              <span class="box-label">Isi Pesan / Laporan Lengkap</span>
              <p class="report-message-full">{{ selectedReport.message }}</p>
            </div>

            <div v-if="selectedReport.admin_reply" class="info-box">
              <span class="box-label">Catatan / Balasan Admin Terakhir</span>
              <div class="report-reply-preview" v-html="sanitizeRichHtml(selectedReport.admin_reply)"></div>
            </div>
          </div>

          <aside class="banner-detail-aside">
            <div class="info-box">
              <span class="box-label">Tindak Lanjut Laporan</span>

              <div v-if="actionError" class="err-banner">{{ actionError }}</div>
              <div v-if="actionSuccess" class="ok-banner">{{ actionSuccess }}</div>

              <form v-if="canWrite" class="cms-form-grid" @submit.prevent="submitFollowUp">
                <div class="cms-field">
                  <label>Status Penanganan</label>
                  <div class="status-chips">
                    <button
                      v-for="st in REPORT_STATUSES"
                      :key="st"
                      type="button"
                      class="status-chip"
                      :class="{ 'is-selected': followUpForm.status === st }"
                      @click="followUpForm.status = st"
                    >
                      {{ statusLabel(st) }}
                    </button>
                  </div>
                </div>

                <div class="cms-field">
                  <label>Balasan / Catatan CS Admin</label>
                  <AppSimpleEditor
                    v-model="followUpForm.admin_reply"
                    :rows="8"
                    placeholder="Tulis hasil peninjauan atau balasan untuk pelapor..."
                  />
                </div>

                <div class="aside-actions">
                  <AppButton
                    type="submit"
                    icon="ri-save-line"
                    :is-loading="updateMutation.isPending.value"
                  >
                    Simpan Tindak Lanjut
                  </AppButton>
                </div>
              </form>
              <p v-else class="sub-text">Akun Anda hanya memiliki akses lihat untuk modul laporan.</p>
            </div>
          </aside>
        </div>
      </div>

      <template v-else>
        <div class="toolbar-row">
          <div class="cms-search-box search-grow">
            <i class="ri-search-line" aria-hidden="true"></i>
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Cari kode tiket, subjek, atau nama pelapor..."
              @input="page = 1"
            />
          </div>

          <div class="filter-sel">
            <AppSelect
              v-model="kindFilter"
              placeholder="Semua Jenis"
              :options="REPORT_KINDS"
              @change="page = 1"
            />
          </div>

          <div class="filter-sel">
            <AppSelect
              v-model="statusFilter"
              placeholder="Semua Status"
              :options="REPORT_STATUSES"
              @change="page = 1"
            />
          </div>
        </div>

        <div v-if="reportsQuery.isLoading.value" class="cms-state-box">Memuat tiket laporan...</div>
        <div v-else-if="reportsQuery.isError.value" class="cms-state-box">
          Gagal memuat daftar laporan &amp; pesan CS.
        </div>
        <div v-else-if="reportsQuery.data.value" class="cms-table-wrap">
          <table class="cms-table">
            <thead>
              <tr>
                <th>Tiket &amp; Waktu</th>
                <th>Subjek &amp; Pesan</th>
                <th>Pelapor</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="rpt in reportsQuery.data.value.items" :key="rpt.id">
                <td>
                  <strong>{{ rpt.ticket_code }}</strong>
                  <div class="sub-text">{{ kindLabel(rpt.kind) }}</div>
                  <div class="sub-text">{{ formatDateTime(rpt.created_at) }}</div>
                </td>
                <td>
                  <strong>{{ rpt.subject }}</strong>
                  <div class="sub-text msg-clamp">{{ rpt.message }}</div>
                  <a
                    v-if="resolveReportedLink(rpt)"
                    :href="resolveReportedLink(rpt)!.href"
                    target="_blank"
                    rel="noreferrer"
                    class="table-report-link"
                    @click.stop
                  >
                    <i class="ri-external-link-line" aria-hidden="true"></i>
                    {{ resolveReportedLink(rpt)!.label }}
                  </a>
                </td>
                <td>
                  <strong>{{ rpt.reporter_name }}</strong>
                  <div class="sub-text">{{ rpt.reporter_phone }}</div>
                </td>
                <td>
                  <StatusBadge
                    :tone="statusTone(rpt.status)"
                    :label="statusLabel(rpt.status)"
                  />
                </td>
                <td>
                  <AppButton variant="secondary" icon="ri-eye-line" @click="openDetail(rpt)">
                    Detail
                  </AppButton>
                </td>
              </tr>
            </tbody>
          </table>

          <AppPagination
            v-model:page="page"
            :total-pages="reportsQuery.data.value.meta.total_pages"
            :total="reportsQuery.data.value.meta.total"
            unit-label="tiket"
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
  width: 170px;
}

.sub-text {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.msg-clamp {
  max-width: 360px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.table-report-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  font-size: 11px;
  font-weight: 600;
  color: var(--accent-bright);
  text-decoration: none;
  max-width: 360px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.table-report-link:hover {
  text-decoration: underline;
}

.inline-banner-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.inline-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.row-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.banner-detail-split {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(260px, 0.9fr);
  gap: 16px;
  align-items: start;
}

@media (max-width: 960px) {
  .banner-detail-split {
    grid-template-columns: 1fr;
  }
}

.banner-detail-main,
.banner-detail-aside {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.banner-hero-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px;
  border-radius: var(--radius-md);
  background: var(--surface);
  border: 1px solid var(--border-subtle);
}

.report-hero-icon {
  width: 56px;
  height: 56px;
  border-radius: var(--radius-md);
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: var(--accent-bright);
  flex-shrink: 0;
}

.banner-hero-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.banner-hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.banner-hero-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.banner-hero-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.info-box {
  padding: 14px;
  border-radius: var(--radius-md);
  background: var(--surface);
  border: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.box-label {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
}

.banner-specs-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

@media (max-width: 600px) {
  .banner-specs-grid {
    grid-template-columns: 1fr;
  }
}

.spec-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
}

.spec-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 500;
  color: var(--text-secondary);
}

.spec-label i {
  font-size: 12.5px;
  color: var(--accent-bright);
}

.spec-item strong {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-primary);
  word-break: break-word;
}

.cta-link {
  font-size: 12px;
  font-weight: 600;
  color: var(--accent-bright);
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.cta-link:hover {
  text-decoration: underline;
}

.report-message-full {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--text-primary);
  white-space: pre-wrap;
}

.report-reply-preview {
  font-size: 13px;
  line-height: 1.6;
  color: var(--text-secondary);
}

.status-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.status-chip {
  padding: 6px 12px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-default);
  background: var(--surface-elevated);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

.status-chip.is-selected {
  border-color: var(--accent-primary);
  background: var(--accent-soft);
  color: var(--accent-primary);
  font-weight: 600;
}

.err-banner {
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  background: var(--danger-soft);
  border: 1px solid var(--danger-border);
  color: var(--danger);
  font-size: 12px;
}

.ok-banner {
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  background: var(--accent-soft);
  border: 1px solid var(--accent-primary);
  color: var(--accent-primary);
  font-size: 12px;
}

.aside-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 4px;
}
</style>
