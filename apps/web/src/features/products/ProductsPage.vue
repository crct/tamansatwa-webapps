<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import {
  CreateProductRequestSchema,
  PRODUCT_SUBCATEGORIES,
  type Product,
  type ProductSubcategory
} from '@tamansatwa/shared';
import {
  createProductApi,
  deleteProductApi,
  fetchCmsProductsApi,
  updateProductApi
} from '@/shared/api/cms.api';
import { ApiClientError } from '@/shared/api/http-client';
import AppButton from '@/shared/components/AppButton.vue';
import AppSimpleEditor from '@/shared/components/AppSimpleEditor.vue';
import AppConfirmModal from '@/shared/components/AppConfirmModal.vue';
import AppImageUpload from '@/shared/components/AppImageUpload.vue';
import AppKpiRow, { type KpiCardItem } from '@/shared/components/AppKpiRow.vue';
import AppSelect from '@/shared/components/AppSelect.vue';
import AppShell from '@/shared/components/AppShell.vue';
import AppThumb from '@/shared/components/AppThumb.vue';
import StatusBadge from '@/shared/components/StatusBadge.vue';
import { formatRupiah } from '@/shared/lib/format';
import { useAuthStore } from '@/shared/stores/auth.store';

const authStore = useAuthStore();
const queryClient = useQueryClient();

const page = ref(1);
const searchQuery = ref('');
const subCategoryFilter = ref<ProductSubcategory | ''>('');
const isFormOpen = ref(false);
const editingId = ref<string | null>(null);
const formError = ref('');
const deleteTarget = ref<Product | null>(null);

const UNIT_OPTIONS = [
  'gram',
  'kilogram',
  'ml',
  'liter',
  'pcs',
  'pack',
  'botol',
  'sachet'
] as const;

const unitAmount = ref('1');
const unitType = ref<string>('pcs');

const formState = reactive({
  sub_category: 'makanan-kucing' as ProductSubcategory,
  title: '',
  description: '',
  image_url: 'images/toko/makanan-kucing-1.webp?v=2',
  unit_label: '1 pcs',
  location: 'Depok',
  price: 25000,
  stock: 20,
  is_active: true
});

function syncUnitLabel(): void {
  const amt = unitAmount.value.trim();
  const unit = unitType.value.trim();
  formState.unit_label = amt ? `${amt} ${unit}` : unit;
}

function parseUnitLabel(raw: string): void {
  const trimmed = String(raw || '').trim();
  const match = trimmed.match(/^(\d+(?:[.,]\d+)?)\s*(.+)$/);
  if (!match) {
    unitAmount.value = '1';
    unitType.value = 'pcs';
    return;
  }
  unitAmount.value = match[1] ?? '1';
  const rawUnit = (match[2] ?? 'pcs').toLowerCase().trim();
  const aliasMap: Record<string, string> = {
    g: 'gram',
    gr: 'gram',
    gram: 'gram',
    kg: 'kilogram',
    kilogram: 'kilogram',
    ml: 'ml',
    l: 'liter',
    liter: 'liter',
    pcs: 'pcs',
    pack: 'pack',
    botol: 'botol',
    sachet: 'sachet'
  };
  unitType.value = aliasMap[rawUnit] ?? (UNIT_OPTIONS.includes(rawUnit as (typeof UNIT_OPTIONS)[number]) ? rawUnit : 'pcs');
}

const canWrite = computed(() => authStore.hasPermission('products:write'));
const canDelete = computed(() => authStore.hasPermission('products:delete'));

const productsQuery = useQuery({
  queryKey: computed(() => [
    'products',
    'cms',
    { page: page.value, q: searchQuery.value, sub_category: subCategoryFilter.value }
  ]),
  queryFn: () =>
    fetchCmsProductsApi({
      page: page.value,
      page_size: 15,
      q: searchQuery.value || undefined,
      sub_category: subCategoryFilter.value || undefined
    })
});

const saveMutation = useMutation({
  mutationFn: async () => {
    syncUnitLabel();
    const parsed = CreateProductRequestSchema.safeParse(formState);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'Input produk tidak valid.');
    }
    if (editingId.value) {
      return updateProductApi(editingId.value, parsed.data);
    }
    return createProductApi(parsed.data);
  },
  onSuccess: async () => {
    isFormOpen.value = false;
    await queryClient.invalidateQueries({ queryKey: ['products'] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  },
  onError: (err) => {
    formError.value = err instanceof ApiClientError || err instanceof Error ? err.message : 'Gagal menyimpan.';
  }
});

const deleteMutation = useMutation({
  mutationFn: (id: string) => deleteProductApi(id),
  onSuccess: async () => {
    deleteTarget.value = null;
    await queryClient.invalidateQueries({ queryKey: ['products'] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  }
});

function openCreateModal(): void {
  editingId.value = null;
  formError.value = '';
  unitAmount.value = '500';
  unitType.value = 'gram';
  Object.assign(formState, {
    sub_category: 'makanan-kucing',
    title: '',
    description: '',
    image_url: 'images/toko/makanan-kucing-1.webp?v=2',
    unit_label: '500 gram',
    location: 'Depok',
    price: 25000,
    stock: 20,
    is_active: true
  });
  isFormOpen.value = true;
}

function openEditModal(item: Product): void {
  editingId.value = item.id;
  formError.value = '';
  parseUnitLabel(item.unit_label);
  Object.assign(formState, {
    sub_category: item.sub_category,
    title: item.title,
    description: item.description,
    image_url: item.image_url,
    unit_label: item.unit_label,
    location: item.location,
    price: item.price,
    stock: item.stock,
    is_active: item.is_active
  });
  isFormOpen.value = true;
}

const kpiItems = computed<KpiCardItem[]>(() => {
  const items = productsQuery.data.value?.items ?? [];
  const total = productsQuery.data.value?.meta.total ?? 0;
  const lowStockCount = items.filter((p) => p.stock <= 5).length;
  const totalStock = items.reduce((sum, p) => sum + p.stock, 0);
  return [
    { label: 'Total Produk Katalog', value: `${total} Produk`, badge: 'Katalog' },
    { label: 'Total Kategori', value: `${PRODUCT_SUBCATEGORIES.length} Kategori`, badge: 'Subkategori', tone: 'info' },
    {
      label: 'Stok Menipis (<= 5)',
      value: `${lowStockCount} Produk`,
      badge: lowStockCount > 0 ? 'Restock' : 'Aman',
      tone: lowStockCount > 0 ? 'warning' : 'success'
    },
    { label: 'Total Stok Tersedia', value: `${totalStock} Unit`, badge: 'Gudang' }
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
            placeholder="Cari nama produk..."
            @input="page = 1"
          />
        </div>
        <div class="filter-sel">
          <AppSelect
            v-model="subCategoryFilter"
            placeholder="Semua Subkategori"
            :options="PRODUCT_SUBCATEGORIES"
            @change="page = 1"
          />
        </div>
        <AppButton v-if="canWrite" icon="ri-add-line" @click="openCreateModal">
          Tambah Produk
        </AppButton>
      </div>

      <div v-if="productsQuery.isLoading.value" class="cms-state-box">Memuat daftar produk...</div>
      <div v-else-if="productsQuery.isError.value" class="cms-state-box">
        Gagal memuat produk.
        <AppButton variant="secondary" @click="productsQuery.refetch()">Coba Lagi</AppButton>
      </div>
      <div
        v-else-if="productsQuery.data.value && productsQuery.data.value.items.length === 0"
        class="cms-state-box"
      >
        Belum ada produk yang cocok dengan filter.
      </div>
      <div v-else-if="productsQuery.data.value" class="cms-table-wrap">
        <table class="cms-table">
          <thead>
            <tr>
              <th>Produk</th>
              <th>Subkategori</th>
              <th>Harga</th>
              <th>Stok</th>
              <th>Pembelian</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in productsQuery.data.value.items" :key="item.id">
              <td>
                <div class="row-media">
                  <AppThumb :src="item.image_url" :alt="item.title" fallback-icon="ri-shopping-bag-3-line" />
                  <div>
                    <strong>{{ item.title }}</strong>
                    <div class="row-sub">{{ item.unit_label }} · {{ item.location }}</div>
                  </div>
                </div>
              </td>
              <td>{{ item.sub_category }}</td>
              <td>{{ formatRupiah(item.price) }}</td>
              <td>
                <div class="stock-cell">
                  <span>{{ item.stock }}</span>
                  <span v-if="item.stock <= 5" class="stock-low-badge">Restock</span>
                </div>
              </td>
              <td>
                <span class="sold-count">{{ item.total_sold ?? 0 }} sold</span>
              </td>
              <td>
                <StatusBadge
                  :tone="item.is_active ? 'success' : 'neutral'"
                  :label="item.is_active ? 'Aktif' : 'Nonaktif'"
                />
              </td>
              <td>
                <div class="row-actions">
                  <AppButton
                    v-if="canWrite"
                    variant="secondary"
                    icon="ri-edit-line"
                    aria-label="Edit produk"
                    @click="openEditModal(item)"
                  />
                  <AppButton
                    v-if="canDelete"
                    variant="danger"
                    icon="ri-delete-bin-line"
                    aria-label="Hapus produk"
                    @click="deleteTarget = item"
                  />
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <div class="cms-pagination">
          <span>Total {{ productsQuery.data.value.meta.total }} produk</span>
          <div class="row-actions">
            <AppButton variant="secondary" :disabled="page <= 1" @click="page -= 1">Sebelumnya</AppButton>
            <AppButton
              variant="secondary"
              :disabled="page >= productsQuery.data.value.meta.total_pages"
              @click="page += 1"
            >
              Berikutnya
            </AppButton>
          </div>
        </div>
      </div>
    </section>

    <div v-if="isFormOpen" class="cms-modal-backdrop" role="dialog" aria-modal="true">
      <form class="cms-modal-panel" @submit.prevent="saveMutation.mutate()">
        <h3>{{ editingId ? 'Edit Produk' : 'Tambah Produk Baru' }}</h3>
        <p v-if="formError" class="form-err">{{ formError }}</p>
        <div class="cms-form-grid">
          <div class="cms-field">
            <label>Judul Produk</label>
            <input v-model="formState.title" class="cms-input" required />
          </div>
          <div class="cms-field">
            <label>Subkategori</label>
            <AppSelect v-model="formState.sub_category" :options="PRODUCT_SUBCATEGORIES" />
          </div>
          <div class="cms-field">
            <label>Harga (Rp)</label>
            <input v-model.number="formState.price" type="number" min="0" class="cms-input" required />
          </div>
          <div class="cms-field">
            <label>Stok</label>
            <input v-model.number="formState.stock" type="number" min="0" class="cms-input" required />
          </div>
          <div class="two-col">
            <div class="cms-field">
              <label>Satuan</label>
              <AppSelect
                v-model="unitType"
                :options="UNIT_OPTIONS"
                @update:model-value="syncUnitLabel"
              />
            </div>
            <div class="cms-field">
              <label>Berat / Isi ({{ unitType }})</label>
              <input
                v-model="unitAmount"
                type="text"
                inputmode="decimal"
                class="cms-input"
                placeholder="Misal: 500 atau 1.5"
                required
                @input="syncUnitLabel"
              />
            </div>
          </div>
          <p class="unit-preview">Tampilan di Storefront: <strong>{{ formState.unit_label }}</strong></p>
          <AppImageUpload v-model="formState.image_url" label="Foto Produk" />
          <div class="cms-field">
            <label>Deskripsi</label>
            <AppSimpleEditor v-model="formState.description" :rows="4" required />
          </div>
          <label class="checkbox-row">
            <input v-model="formState.is_active" type="checkbox" />
            <span>Tampilkan sebagai produk aktif</span>
          </label>
          <div class="modal-actions">
            <AppButton variant="secondary" @click="isFormOpen = false">Batal</AppButton>
            <AppButton type="submit" :is-loading="saveMutation.isPending.value">Simpan</AppButton>
          </div>
        </div>
      </form>
    </div>

    <AppConfirmModal
      :is-open="Boolean(deleteTarget)"
      title="Hapus Produk?"
      :description="`Produk '${deleteTarget?.title ?? ''}' akan dinonaktifkan dari katalog.`"
      :is-loading="deleteMutation.isPending.value"
      @cancel="deleteTarget = null"
      @confirm="deleteTarget && deleteMutation.mutate(deleteTarget.id)"
    />
  </AppShell>
</template>

<style scoped>
.search-grow {
  flex: 1;
  min-width: 220px;
}

.two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.unit-preview {
  margin: -4px 0 0;
  font-size: 11.5px;
  color: var(--text-muted);
}

.unit-preview strong {
  color: var(--accent-bright);
}

.stock-cell {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.stock-low-badge {
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(245, 158, 11, 0.16);
  border: 1px solid rgba(245, 158, 11, 0.35);
  color: #fbbf24;
  font-size: 10.5px;
  font-weight: 600;
}

.filter-sel {
  width: 210px;
}

.row-media {
  display: flex;
  align-items: center;
  gap: 15px;
}

.row-sub {
  font-size: 12px;
  color: var(--text-secondary);
}

.row-actions {
  display: flex;
  gap: var(--space-2);
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-3);
  margin-top: var(--space-3);
}

.checkbox-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: 13px;
}

.form-err {
  color: var(--danger);
  font-size: 13px;
}
</style>
