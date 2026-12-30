<script setup lang="ts">
import { computed, ref } from 'vue';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import {
  deleteMediaLibraryApi,
  fetchMediaLibraryApi,
  type MediaLibraryItem,
  type MediaSourceCode
} from '@/shared/api/cms.api';
import { useAuthStore } from '@/shared/stores/auth.store';
import AppButton from '@/shared/components/AppButton.vue';
import AppConfirmModal from '@/shared/components/AppConfirmModal.vue';
import AppKpiRow, { type KpiCardItem } from '@/shared/components/AppKpiRow.vue';
import AppShell from '@/shared/components/AppShell.vue';

const queryClient = useQueryClient();
const fileInputRef = ref<HTMLInputElement | null>(null);
const search = ref('');
const filterType = ref<'all' | 'image' | 'video'>('all');
const filterSource = ref<'all' | MediaSourceCode>('all');
const isUploading = ref(false);
const uploadError = ref('');
const copiedUrl = ref('');
const deletingItem = ref<MediaLibraryItem | null>(null);
const previewingItem = ref<MediaLibraryItem | null>(null);

const mediaQuery = useQuery({
  queryKey: ['cms-media-library'],
  queryFn: fetchMediaLibraryApi
});

const filteredItems = computed(() => {
  const list = mediaQuery.data.value?.items ?? [];
  const q = search.value.trim().toLowerCase();
  return list.filter((item) => {
    if (filterType.value === 'image' && !item.mime_type.startsWith('image/')) return false;
    if (filterType.value === 'video' && !item.mime_type.startsWith('video/')) return false;
    if (filterSource.value !== 'all' && item.source !== filterSource.value) return false;
    if (
      q &&
      !item.filename.toLowerCase().includes(q) &&
      !item.folder.includes(q) &&
      !(item.source_label || '').toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });
});

const sourceOptions: Array<{ value: 'all' | MediaSourceCode; label: string }> = [
  { value: 'all', label: 'Semua Sumber' },
  { value: 'chat', label: 'Chat' },
  { value: 'marketplace', label: 'Marketplace' },
  { value: 'products', label: 'Produk Toko' },
  { value: 'orders', label: 'Pesanan Toko' },
  { value: 'escrows', label: 'Rekber' },
  { value: 'petspots', label: 'Pet Spot' },
  { value: 'articles', label: 'Artikel' },
  { value: 'banners', label: 'Banner' },
  { value: 'events', label: 'Event' },
  { value: 'notifications', label: 'Notifikasi' },
  { value: 'users', label: 'Profil User' },
  { value: 'unused', label: 'Belum Dipakai' }
];

const kpis = computed<KpiCardItem[]>(() => {
  const list = mediaQuery.data.value?.items ?? [];
  const imgs = list.filter((i) => i.mime_type.startsWith('image/')).length;
  const vids = list.filter((i) => i.mime_type.startsWith('video/')).length;
  const totalBytes = list.reduce((acc, i) => acc + i.size_bytes, 0);
  return [
    { label: 'Total Media', value: String(list.length), icon: 'ri-image-2-line', tone: 'neutral' },
    { label: 'Gambar', value: String(imgs), icon: 'ri-image-line', tone: 'success' },
    { label: 'Video', value: String(vids), icon: 'ri-film-line', tone: 'info' },
    { label: 'Total Ukuran', value: formatBytes(totalBytes), icon: 'ri-hard-drive-2-line', tone: 'warning' }
  ];
});

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

async function handleUploadChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  input.value = '';
  if (!files.length) return;

  uploadError.value = '';
  isUploading.value = true;
  try {
    const token = useAuthStore().session?.access_token;
    for (const file of files) {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/v1/uploads', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData
      });
      const data = (await res.json().catch(() => null)) as { url?: string; message?: string } | null;
      if (!res.ok || !data?.url) {
        throw new Error(data?.message ?? `Gagal mengunggah ${file.name}.`);
      }
    }
    queryClient.invalidateQueries({ queryKey: ['cms-media-library'] });
  } catch (err) {
    uploadError.value = err instanceof Error ? err.message : 'Gagal mengunggah media.';
  } finally {
    isUploading.value = false;
  }
}

async function copyText(text: string, key: string) {
  try {
    await navigator.clipboard.writeText(text);
    copiedUrl.value = key;
    setTimeout(() => {
      if (copiedUrl.value === key) copiedUrl.value = '';
    }, 1800);
  } catch {
    // ignore clipboard fallback
  }
}

const deleteMutation = useMutation({
  mutationFn: (item: MediaLibraryItem) => deleteMediaLibraryApi(item.folder, item.filename),
  onSuccess: () => {
    deletingItem.value = null;
    queryClient.invalidateQueries({ queryKey: ['cms-media-library'] });
  }
});
</script>

<template>
  <AppShell>
    <div class="media-page">
      <div class="media-head">
        <div>
          <h1 class="media-heading">Media Library</h1>
          <p class="media-sub">Seluruh gambar dan video yang diunggah dari Artikel, Pet Spot, Banner, dan Produk tersimpan di sini.</p>
        </div>
        <div>
          <AppButton :loading="isUploading" @click="fileInputRef?.click()">
            <i class="ri-upload-cloud-2-line" aria-hidden="true"></i>
            Upload Media
          </AppButton>
          <input
            ref="fileInputRef"
            type="file"
            accept="image/*,video/*"
            multiple
            hidden
            @change="handleUploadChange"
          />
        </div>
      </div>

      <div v-if="uploadError" class="media-err">{{ uploadError }}</div>

      <AppKpiRow :items="kpis" />

      <div class="media-filters">
        <input v-model="search" type="search" class="media-search" placeholder="Cari nama file, sumber, atau folder (YYYY-MM)..." />
        <select v-model="filterSource" class="media-select" aria-label="Filter sumber media">
          <option v-for="opt in sourceOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
        </select>
        <div class="media-tabs">
          <button type="button" :class="{ active: filterType === 'all' }" @click="filterType = 'all'">Semua</button>
          <button type="button" :class="{ active: filterType === 'image' }" @click="filterType = 'image'">Gambar</button>
          <button type="button" :class="{ active: filterType === 'video' }" @click="filterType = 'video'">Video</button>
        </div>
      </div>

      <div v-if="mediaQuery.isLoading.value" class="media-state">Memuat galeri media...</div>
      <div v-else-if="!filteredItems.length" class="media-state">Belum ada file media yang diunggah.</div>
      <div v-else class="media-grid">
        <div v-for="item in filteredItems" :key="item.url" class="media-card">
          <div class="media-preview" @click="previewingItem = item">
            <span class="media-source-badge" :class="`is-${item.source || 'unused'}`">
              {{ item.source_label || 'Belum Dipakai' }}
            </span>
            <video v-if="item.mime_type.startsWith('video/')" :src="item.url" muted playsinline preload="metadata"></video>
            <img v-else :src="item.url" :alt="item.filename" loading="lazy" />
          </div>
          <div class="media-body">
            <div class="media-name" :title="item.filename">{{ item.filename }}</div>
            <div class="media-meta">{{ formatBytes(item.size_bytes) }} · {{ formatDate(item.created_at) }}</div>
            <div class="media-actions">
              <button
                type="button"
                class="media-btn media-btn--accent"
                title="Lihat gambar atau video ukuran penuh"
                @click="previewingItem = item"
              >
                <i class="ri-eye-line"></i>
                View
              </button>
              <button
                type="button"
                class="media-btn"
                title="Salin URL media"
                @click="copyText(item.url, item.url + ':url')"
              >
                <i class="ri-link"></i>
                {{ copiedUrl === item.url + ':url' ? 'Copied!' : 'Copy' }}
              </button>
              <button
                type="button"
                class="media-btn media-btn--danger"
                title="Hapus file"
                @click="deletingItem = item"
              >
                <i class="ri-delete-bin-line"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <Teleport to="body">
      <div
        v-if="previewingItem"
        class="media-lightbox"
        role="dialog"
        aria-modal="true"
        @click.self="previewingItem = null"
      >
        <div class="media-lightbox__box">
          <div class="media-lightbox__head">
            <div class="media-lightbox__title-wrap">
              <span class="media-source-badge media-source-badge--inline" :class="`is-${previewingItem.source || 'unused'}`">
                {{ previewingItem.source_label || 'Belum Dipakai' }}
              </span>
              <strong class="media-lightbox__name">{{ previewingItem.filename }}</strong>
              <span class="media-lightbox__meta">
                {{ formatBytes(previewingItem.size_bytes) }} · {{ formatDate(previewingItem.created_at) }}
              </span>
            </div>
            <button type="button" class="media-lightbox__close" aria-label="Tutup preview" @click="previewingItem = null">
              <i class="ri-close-line"></i>
            </button>
          </div>
          <div class="media-lightbox__stage">
            <video
              v-if="previewingItem.mime_type.startsWith('video/')"
              :src="previewingItem.url"
              controls
              autoplay
              playsinline
              class="media-lightbox__media"
            ></video>
            <img
              v-else
              :src="previewingItem.url"
              :alt="previewingItem.filename"
              class="media-lightbox__media"
            />
          </div>
          <div class="media-lightbox__foot">
            <button
              type="button"
              class="media-btn"
              @click="copyText(previewingItem.url, previewingItem.url + ':modal')"
            >
              <i class="ri-link"></i>
              {{ copiedUrl === previewingItem.url + ':modal' ? 'URL Tersalin!' : 'Salin URL' }}
            </button>
            <a :href="previewingItem.url" target="_blank" rel="noopener noreferrer" class="media-btn">
              <i class="ri-external-link-line"></i>
              Buka Tab Baru
            </a>
          </div>
        </div>
      </div>
    </Teleport>

    <AppConfirmModal
      :is-open="Boolean(deletingItem)"
      title="Hapus File Media?"
      :description="`File '${deletingItem?.filename ?? ''}' akan dihapus dari server. Pastikan tidak sedang dipakai di artikel atau produk aktif.`"
      confirm-label="Ya, Hapus"
      :is-loading="deleteMutation.isPending.value"
      @cancel="deletingItem = null"
      @confirm="deletingItem && deleteMutation.mutate(deletingItem)"
    />
  </AppShell>
</template>

<style scoped>
.media-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.media-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.media-heading {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
}

.media-sub {
  margin: 4px 0 0;
  color: #94a3b8;
  font-size: 13px;
}

.media-err {
  padding: 10px 14px;
  border-radius: 10px;
  background: rgba(239, 68, 68, 0.14);
  border: 1px solid rgba(239, 68, 68, 0.35);
  color: #fca5a5;
  font-size: 13px;
}

.media-filters {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.media-search {
  flex: 1;
  min-width: 220px;
  padding: 10px 14px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: #14181b;
  color: #f8fafc;
  font-size: 13.5px;
}

.media-select {
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: #14181b;
  color: #f8fafc;
  font-size: 13px;
  cursor: pointer;
}

.media-preview {
  position: relative;
  cursor: pointer;
}

.media-source-badge--inline {
  position: static;
  display: inline-flex;
  align-items: center;
}

.media-lightbox {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(5, 8, 12, 0.84);
  backdrop-filter: blur(6px);
}

.media-lightbox__box {
  width: min(920px, 100%);
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  border-radius: 16px;
  background: #121619;
  border: 1px solid rgba(255, 255, 255, 0.12);
  overflow: hidden;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
}

.media-lightbox__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.media-lightbox__title-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex-wrap: wrap;
}

.media-lightbox__name {
  color: #f8fafc;
  font-size: 13.5px;
  word-break: break-all;
}

.media-lightbox__meta {
  color: #94a3b8;
  font-size: 12px;
}

.media-lightbox__close {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: #f8fafc;
  font-size: 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}

.media-lightbox__close:hover {
  background: rgba(255, 255, 255, 0.14);
}

.media-lightbox__stage {
  flex: 1;
  min-height: 240px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: #0a0d10;
  overflow: auto;
}

.media-lightbox__media {
  max-width: 100%;
  max-height: 68vh;
  border-radius: 10px;
  object-fit: contain;
}

.media-lightbox__foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 18px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.media-source-badge {
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 2;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.01em;
  background: rgba(15, 23, 42, 0.85);
  color: #e2e8f0;
  border: 1px solid rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(4px);
}

.media-source-badge.is-chat {
  background: rgba(14, 165, 233, 0.88);
  color: #fff;
}

.media-source-badge.is-marketplace,
.media-source-badge.is-products {
  background: rgba(46, 184, 114, 0.9);
  color: #052e16;
}

.media-source-badge.is-orders,
.media-source-badge.is-escrows {
  background: rgba(245, 158, 11, 0.9);
  color: #1f1300;
}

.media-source-badge.is-petspots,
.media-source-badge.is-articles,
.media-source-badge.is-banners,
.media-source-badge.is-events {
  background: rgba(139, 92, 246, 0.88);
  color: #fff;
}

.media-source-badge.is-unused {
  background: rgba(71, 85, 105, 0.88);
  color: #cbd5e1;
}

.media-tabs {
  display: inline-flex;
  gap: 6px;
}

.media-tabs button {
  padding: 8px 14px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: #14181b;
  color: #cbd5e1;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.media-tabs button.active {
  background: #2eb872;
  border-color: #2eb872;
  color: #ffffff;
}

.media-state {
  padding: 40px;
  text-align: center;
  color: #94a3b8;
  background: #181c20;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.media-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 14px;
}

.media-card {
  background: #181c20;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.media-preview {
  width: 100%;
  aspect-ratio: 16 / 10;
  background: #101316;
  overflow: hidden;
}

.media-preview img,
.media-preview video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.media-body {
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.media-name {
  font-size: 12px;
  font-weight: 600;
  color: #f8fafc;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.media-meta {
  font-size: 11px;
  color: #94a3b8;
}

.media-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
}

.media-btn {
  flex: 1;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.04);
  color: #e2e8f0;
  font-size: 11px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  cursor: pointer;
}

.media-btn--accent {
  color: #4ade80;
  border-color: rgba(46, 184, 114, 0.3);
  background: rgba(46, 184, 114, 0.1);
}

.media-btn--danger {
  flex: 0 0 auto;
  color: #f87171;
  border-color: rgba(239, 68, 68, 0.25);
  background: rgba(239, 68, 68, 0.08);
}
</style>
