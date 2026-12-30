<script setup lang="ts">
import { computed, ref } from 'vue';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import {
  CATEGORY_SCOPES,
  type CategoryScope,
  type CreateCategoryRequest,
  type MasterCategory
} from '@tamansatwa/shared';
import {
  createCategoryApi,
  deleteCategoryApi,
  fetchCmsCategoriesApi,
  updateCategoryApi
} from '@/shared/api/cms.api';
import { ApiClientError } from '@/shared/api/http-client';
import AppButton from '@/shared/components/AppButton.vue';
import AppConfirmModal from '@/shared/components/AppConfirmModal.vue';
import AppKpiRow, { type KpiCardItem } from '@/shared/components/AppKpiRow.vue';
import AppLottieIcon from '@/shared/components/AppLottieIcon.vue';
import AppPagination from '@/shared/components/AppPagination.vue';
import AppSelect from '@/shared/components/AppSelect.vue';
import AppShell from '@/shared/components/AppShell.vue';
import StatusBadge from '@/shared/components/StatusBadge.vue';
import { useAuthStore } from '@/shared/stores/auth.store';
import CategoryFormModal from './CategoryFormModal.vue';

const authStore = useAuthStore();
const queryClient = useQueryClient();

const page = ref(1);
const searchQuery = ref('');
const scopeFilter = ref<CategoryScope | ''>('');
const isFormOpen = ref(false);
const editingItem = ref<MasterCategory | null>(null);
const formError = ref('');
const deleteTarget = ref<MasterCategory | null>(null);

const canWrite = computed(() => authStore.hasPermission('categories:write'));
const canDelete = computed(() => authStore.hasPermission('categories:delete'));

const categoriesQuery = useQuery({
  queryKey: computed(() => [
    'categories',
    'cms',
    { page: page.value, q: searchQuery.value, scope: scopeFilter.value }
  ]),
  queryFn: () =>
    fetchCmsCategoriesApi({
      page: page.value,
      page_size: 30,
      q: searchQuery.value || undefined,
      scope: scopeFilter.value || undefined
    })
});

const saveMutation = useMutation({
  mutationFn: (payload: CreateCategoryRequest) => {
    if (editingItem.value) {
      return updateCategoryApi(editingItem.value.id, payload);
    }
    return createCategoryApi(payload);
  },
  onSuccess: async () => {
    isFormOpen.value = false;
    await queryClient.invalidateQueries({ queryKey: ['categories'] });
  },
  onError: (err) => {
    formError.value = err instanceof ApiClientError ? err.message : 'Gagal menyimpan kategori.';
  }
});

const deleteMutation = useMutation({
  mutationFn: (id: string) => deleteCategoryApi(id),
  onSuccess: async () => {
    deleteTarget.value = null;
    await queryClient.invalidateQueries({ queryKey: ['categories'] });
  }
});

const CATEGORY_LOTTIE_MAP: Record<string, string> = {
  kucing: '/images/icon-animal/icon-kucing-B.json',
  anjing: '/images/icon-animal/icon-anjing-B.json',
  ikan: '/images/icon-animal/icon-ikan-B.json',
  burung: '/images/icon-animal/icon-burung-B.json',
  tanaman: '/images/icon-tanaman.json',
  reptil: '/images/icon-animal/icon-reptil-B.json',
  supply: '/images/icon-supply.json',
  ayam: '/images/icon-animal/icon-ayam-B.json',
  mamalia: '/images/icon-animal/icon-mamalia-B.json',
  lainnya: '/images/icon-lainnya.json'
};

function getCategoryLottie(cat: MasterCategory): string {
  const slug = cat.slug.toLowerCase();
  if (CATEGORY_LOTTIE_MAP[slug]) return CATEGORY_LOTTIE_MAP[slug];
  if (cat.scope === 'toko') return CATEGORY_LOTTIE_MAP.supply ?? '/images/icon-supply.json';
  return CATEGORY_LOTTIE_MAP.lainnya ?? '/images/icon-lainnya.json';
}

function openCreate(): void {
  editingItem.value = null;
  formError.value = '';
  isFormOpen.value = true;
}

function openEdit(item: MasterCategory): void {
  editingItem.value = item;
  formError.value = '';
  isFormOpen.value = true;
}

const kpiItems = computed<KpiCardItem[]>(() => {
  const items = categoriesQuery.data.value?.items ?? [];
  const total = categoriesQuery.data.value?.meta.total ?? 0;
  const tokoCount = items.filter((c) => c.scope === 'toko').length;
  const marketCount = items.filter((c) => c.scope === 'marketplace').length;
  return [
    { label: 'Total Master Kategori', value: `${total} Kategori`, badge: 'Master' },
    { label: 'Kategori Toko Resmi', value: `${tokoCount} Item`, badge: 'Toko' },
    { label: 'Kategori Marketplace', value: `${marketCount} Item`, badge: 'Satwa' }
  ];
});
</script>

<template>
  <AppShell>
    <AppKpiRow :items="kpiItems" />

    <section class="cms-card">
      <div class="toolbar-row">
        <div class="cms-search-box search-grow">
          <i class="ri-search-line" aria-hidden="true"></i>
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari nama atau slug kategori..."
            @input="page = 1"
          />
        </div>

        <div class="filter-sel">
          <AppSelect
            v-model="scopeFilter"
            placeholder="Semua Scope"
            :options="CATEGORY_SCOPES"
            @change="page = 1"
          />
        </div>

        <AppButton v-if="canWrite" icon="ri-add-line" @click="openCreate">
          New Category
        </AppButton>
      </div>

      <div v-if="categoriesQuery.isLoading.value" class="cms-state-box">Memuat kategori...</div>
      <div v-else-if="categoriesQuery.isError.value" class="cms-state-box">
        Gagal memuat master kategori.
      </div>
      <div v-else-if="categoriesQuery.data.value" class="cms-table-wrap">
        <table class="cms-table">
          <thead>
            <tr>
              <th>Ikon &amp; Nama</th>
              <th>Slug</th>
              <th>Scope</th>
              <th>Urutan</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="cat in categoriesQuery.data.value.items" :key="cat.id">
              <td>
                <div class="name-row">
                  <span class="cat-icon-box">
                    <AppLottieIcon :src="getCategoryLottie(cat)" :size="28" />
                  </span>
                  <div>
                    <strong>{{ cat.name }}</strong>
                    <div v-if="cat.parent_slug" class="sub-text">Parent: {{ cat.parent_slug }}</div>
                  </div>
                </div>
              </td>
              <td><code>{{ cat.slug }}</code></td>
              <td>
                <span class="scope-tag">{{ cat.scope }}</span>
              </td>
              <td>#{{ cat.sort_order }}</td>
              <td>
                <StatusBadge
                  :tone="cat.is_active ? 'success' : 'neutral'"
                  :label="cat.is_active ? 'Aktif' : 'Nonaktif'"
                />
              </td>
              <td>
                <div class="row-actions">
                  <AppButton
                    v-if="canWrite"
                    variant="secondary"
                    icon="ri-edit-line"
                    aria-label="Edit kategori"
                    @click="openEdit(cat)"
                  />
                  <AppButton
                    v-if="canDelete"
                    variant="danger"
                    icon="ri-delete-bin-line"
                    aria-label="Hapus kategori"
                    @click="deleteTarget = cat"
                  />
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <AppPagination
          v-model:page="page"
          :total-pages="categoriesQuery.data.value.meta.total_pages"
          :total="categoriesQuery.data.value.meta.total"
          unit-label="kategori"
        />
      </div>
    </section>

    <CategoryFormModal
      :is-open="isFormOpen"
      :editing-item="editingItem"
      :is-loading="saveMutation.isPending.value"
      :error-message="formError"
      @close="isFormOpen = false"
      @submit="(p) => saveMutation.mutate(p)"
      @validation-error="(msg) => (formError = msg)"
    />

    <AppConfirmModal
      :is-open="Boolean(deleteTarget)"
      title="Hapus Kategori?"
      :description="`Kategori '${deleteTarget?.name ?? ''}' akan dihapus dari master Storefront.`"
      :is-loading="deleteMutation.isPending.value"
      @cancel="deleteTarget = null"
      @confirm="deleteTarget && deleteMutation.mutate(deleteTarget.id)"
    />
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
  text-transform: capitalize;
}

.name-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.cat-icon-box {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-sm);
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.scope-tag {
  text-transform: capitalize;
  font-weight: 600;
  color: var(--accent-bright);
  font-size: 11.5px;
}

.sub-text {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.row-actions {
  display: flex;
  gap: 6px;
}
</style>
