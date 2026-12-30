<script setup lang="ts">
import { computed, ref } from 'vue';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import {
  ARTICLE_CATEGORIES,
  ARTICLE_STATUSES,
  type ArticleCategory,
  type ArticleItem,
  type ArticleStatus,
  type CreateArticleRequest
} from '@tamansatwa/shared';
import {
  createArticleApi,
  deleteArticleApi,
  fetchCmsArticlesApi,
  updateArticleApi
} from '@/shared/api/cms.api';
import { ApiClientError } from '@/shared/api/http-client';
import AppActionMenu, { type ActionMenuItem } from '@/shared/components/AppActionMenu.vue';
import AppButton from '@/shared/components/AppButton.vue';
import AppConfirmModal from '@/shared/components/AppConfirmModal.vue';
import AppKpiRow, { type KpiCardItem } from '@/shared/components/AppKpiRow.vue';
import AppPagination from '@/shared/components/AppPagination.vue';
import AppSelect from '@/shared/components/AppSelect.vue';
import AppShell from '@/shared/components/AppShell.vue';
import AppThumb from '@/shared/components/AppThumb.vue';
import StatusBadge from '@/shared/components/StatusBadge.vue';
import ArticleFormModal from './ArticleFormModal.vue';

const queryClient = useQueryClient();

const page = ref(1);
const search = ref('');
const category = ref<ArticleCategory | ''>('');
const status = ref<ArticleStatus | ''>('');

const formOpen = ref(false);
const editingArticle = ref<ArticleItem | null>(null);
const formError = ref<string | null>(null);
const deletingArticle = ref<ArticleItem | null>(null);

const STOREFRONT_ORIGIN =
  (import.meta.env.VITE_STOREFRONT_ORIGIN as string | undefined) || 'http://127.0.0.1:5500';

function resolveCover(raw?: string | null): string {
  const url = String(raw || '').trim();
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('/v1/')) {
    return url;
  }
  return `${STOREFRONT_ORIGIN.replace(/\/$/, '')}/${url.replace(/^\/+/, '')}`;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatCategory(cat: ArticleCategory): string {
  const map: Record<ArticleCategory, string> = {
    satwa: 'Satwa',
    tanaman: 'Tanaman',
    perawatan: 'Perawatan',
    adopsi: 'Adopsi',
    aquascape: 'Aquascape'
  };
  return map[cat] ?? cat;
}

const categoryOptions = [
  { value: '', label: 'Semua Kategori' },
  ...ARTICLE_CATEGORIES.map((c) => ({ value: c, label: formatCategory(c) }))
];

const statusOptions = [
  { value: '', label: 'Semua Status' },
  ...ARTICLE_STATUSES.map((s) => ({ value: s, label: s === 'published' ? 'Published' : 'Draft' }))
];

const articlesQuery = useQuery({
  queryKey: computed(() => ['cms-articles', page.value, search.value, category.value, status.value]),
  queryFn: () =>
    fetchCmsArticlesApi({
      page: page.value,
      page_size: 20,
      q: search.value,
      category: category.value,
      status: status.value
    })
});

const kpis = computed<KpiCardItem[]>(() => {
  const items = articlesQuery.data.value?.items ?? [];
  const total = articlesQuery.data.value?.meta.total ?? 0;
  const published = items.filter((a) => a.status === 'published').length;
  const drafts = items.filter((a) => a.status === 'draft').length;
  const views = items.reduce((sum, a) => sum + (a.views_count || 0), 0);
  return [
    { label: 'Total Artikel', value: String(total), icon: 'ri-article-line', tone: 'neutral' },
    { label: 'Published', value: String(published), icon: 'ri-checkbox-circle-line', tone: 'success' },
    { label: 'Draft', value: String(drafts), icon: 'ri-draft-line', tone: 'warning' },
    { label: 'Total Pembaca', value: views.toLocaleString('id-ID'), icon: 'ri-eye-line', tone: 'info' }
  ];
});

const saveMutation = useMutation({
  mutationFn: (payload: CreateArticleRequest) =>
    editingArticle.value
      ? updateArticleApi(editingArticle.value.id, payload)
      : createArticleApi(payload),
  onSuccess: () => {
    formOpen.value = false;
    editingArticle.value = null;
    formError.value = null;
    queryClient.invalidateQueries({ queryKey: ['cms-articles'] });
  },
  onError: (err) => {
    formError.value = err instanceof ApiClientError ? err.message : 'Gagal menyimpan artikel.';
  }
});

const deleteMutation = useMutation({
  mutationFn: (id: string) => deleteArticleApi(id),
  onSuccess: () => {
    deletingArticle.value = null;
    queryClient.invalidateQueries({ queryKey: ['cms-articles'] });
  }
});

function openCreate() {
  editingArticle.value = null;
  formError.value = null;
  formOpen.value = true;
}

function openEdit(item: ArticleItem) {
  editingArticle.value = item;
  formError.value = null;
  formOpen.value = true;
}

function openStorefrontPreview(item: ArticleItem) {
  window.open(`${STOREFRONT_ORIGIN}/artikel-detail.html?slug=${encodeURIComponent(item.slug)}`, '_blank', 'noopener');
}

function getArticleActionItems(): ActionMenuItem[] {
  return [
    { key: 'edit', label: 'Edit', icon: 'ri-edit-line' },
    { key: 'delete', label: 'Hapus', icon: 'ri-delete-bin-line', tone: 'danger' }
  ];
}

function handleArticleAction(item: ArticleItem, key: string): void {
  if (key === 'edit') {
    openEdit(item);
  } else if (key === 'delete') {
    deletingArticle.value = item;
  }
}
</script>

<template>
  <AppShell>
    <div class="art-page">
      <div class="art-head">
        <div>
          <h1 class="art-heading">Manajemen Artikel</h1>
          <p class="art-sub">Kelola artikel edukasi satwa &amp; tanaman yang tampil di halaman beranda Storefront.</p>
        </div>
        <AppButton @click="openCreate">
          <i class="ri-add-line" aria-hidden="true"></i>
          Tambah Artikel
        </AppButton>
      </div>

      <AppKpiRow :items="kpis" />

      <div class="art-filters">
        <input
          v-model="search"
          type="search"
          class="art-search"
          placeholder="Cari judul artikel atau author..."
          @input="page = 1"
        />
        <AppSelect v-model="category" :options="categoryOptions" @update:model-value="page = 1" />
        <AppSelect v-model="status" :options="statusOptions" @update:model-value="page = 1" />
      </div>

      <div class="art-table-card">
        <div v-if="articlesQuery.isLoading.value" class="art-state">Memuat daftar artikel...</div>
        <div v-else-if="!articlesQuery.data.value?.items.length" class="art-state">Belum ada artikel.</div>
        <table v-else class="art-table">
          <thead>
            <tr>
              <th>Artikel</th>
              <th>Kategori</th>
              <th>Author</th>
              <th>Publish Date</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in articlesQuery.data.value.items" :key="item.id">
              <td>
                <div class="art-row-media">
                  <AppThumb :src="resolveCover(item.cover_url)" :alt="item.title" fallback-icon="ri-article-line" />
                  <div>
                    <strong class="art-row-title">{{ item.title }}</strong>
                    <div class="art-row-excerpt">{{ item.excerpt }}</div>
                  </div>
                </div>
              </td>
              <td><span class="art-cat-tag">{{ formatCategory(item.category) }}</span></td>
              <td>{{ item.author }}</td>
              <td>{{ formatDate(item.published_at) }}</td>
              <td>
                <StatusBadge
                  :tone="item.status === 'published' ? 'success' : 'warning'"
                  :label="item.status === 'published' ? 'Published' : 'Draft'"
                />
              </td>
              <td>
                <div class="art-row-actions">
                  <AppButton
                    variant="secondary"
                    icon="ri-eye-line"
                    @click="openStorefrontPreview(item)"
                  >
                    Detail
                  </AppButton>
                  <AppActionMenu
                    :items="getArticleActionItems()"
                    :label="`Aksi untuk ${item.title}`"
                    @select="handleArticleAction(item, $event)"
                  />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <AppPagination
        v-if="articlesQuery.data.value"
        :page="articlesQuery.data.value.meta.page"
        :total-pages="articlesQuery.data.value.meta.total_pages"
        :total="articlesQuery.data.value.meta.total"
        @change="(p: number) => (page = p)"
      />
    </div>

    <ArticleFormModal
      :open="formOpen"
      :article="editingArticle"
      :submitting="saveMutation.isPending.value"
      :error-message="formError"
      @close="formOpen = false"
      @submit="(payload) => saveMutation.mutate(payload)"
    />

    <AppConfirmModal
      :is-open="Boolean(deletingArticle)"
      title="Hapus Artikel?"
      :description="`Artikel '${deletingArticle?.title ?? ''}' akan dihapus permanen.`"
      confirm-label="Ya, Hapus"
      :is-loading="deleteMutation.isPending.value"
      @cancel="deletingArticle = null"
      @confirm="deletingArticle && deleteMutation.mutate(deletingArticle.id)"
    />
  </AppShell>
</template>

<style scoped>
.art-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.art-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.art-heading {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
}

.art-sub {
  margin: 4px 0 0;
  color: #94a3b8;
  font-size: 13px;
}

.art-filters {
  display: grid;
  grid-template-columns: 1.8fr 1fr 1fr;
  gap: 12px;
}

.art-search {
  width: 100%;
  padding: 10px 14px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: #14181b;
  color: #f8fafc;
  font-size: 13.5px;
}

.art-table-card {
  background: #181c20;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  overflow-x: auto;
}

.art-state {
  padding: 36px;
  text-align: center;
  color: #94a3b8;
}

.art-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.art-table th,
.art-table td {
  padding: 12px 14px;
  text-align: left;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  vertical-align: middle;
}

.art-table th {
  color: #94a3b8;
  font-weight: 600;
  font-size: 12px;
}

.art-row-media {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 280px;
}

.art-row-title {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: 13.5px;
  line-height: 1.35;
}

.art-row-excerpt {
  margin-top: 3px;
  color: #94a3b8;
  font-size: 12px;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.art-cat-tag {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(46, 184, 114, 0.14);
  color: #4ade80;
  font-size: 11.5px;
  font-weight: 600;
}

.art-row-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
</style>
