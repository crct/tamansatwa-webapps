<script setup lang="ts">
import { ref, watch } from 'vue';
import AppButton from './AppButton.vue';
import AppThumb from './AppThumb.vue';

const props = withDefaults(
  defineProps<{
    modelValue: string;
    mediaUrls?: string[];
    label?: string;
    size?: 'md' | 'wide';
    useCustomPreview?: boolean;
  }>(),
  {
    mediaUrls: undefined,
    label: 'Gambar / Video',
    size: 'md',
    useCustomPreview: false
  }
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
  'update:mediaUrls': [urls: string[]];
  preview: [url: string];
}>();

const fileInputRef = ref<HTMLInputElement | null>(null);
const isUploading = ref(false);
const isDragging = ref(false);
const uploadProgress = ref('');
const uploadError = ref('');
const gallery = ref<string[]>([]);
const previewVideoUrl = ref<string | null>(null);

function isVideoMedia(url: string): boolean {
  return /\.(mp4|webm|mov)(\?|$)/i.test(String(url || '').trim());
}

function handleMediaItemClick(url: string): void {
  const wasCover = props.modelValue === url;
  selectAsCover(url);
  if (isVideoMedia(url) && (wasCover || gallery.value.length === 1)) {
    handleMediaPreview(url);
  }
}

function handleMediaPreview(url: string): void {
  if (props.useCustomPreview) {
    emit('preview', url);
    return;
  }
  previewVideoUrl.value = url;
}

watch(
  () => props.mediaUrls,
  (nextUrls) => {
    if (!Array.isArray(nextUrls)) return;
    const merged: string[] = [];
    const pushUnique = (raw?: string | null) => {
      const val = String(raw || '').trim();
      if (val && !merged.includes(val)) merged.push(val);
    };
    pushUnique(props.modelValue);
    for (const item of nextUrls) pushUnique(item);
    gallery.value = merged;
  },
  { immediate: true, deep: true }
);

watch(
  () => props.modelValue,
  (nextVal) => {
    const val = String(nextVal || '').trim();
    if (val && !gallery.value.includes(val)) {
      gallery.value = [...gallery.value, val];
    }
  },
  { immediate: true }
);

function emitGalleryUpdate(nextGallery: string[], nextCover?: string): void {
  gallery.value = nextGallery;
  emit('update:mediaUrls', [...nextGallery]);
  if (nextCover !== undefined) {
    emit('update:modelValue', nextCover);
  }
}

function selectAsCover(url: string): void {
  emit('update:modelValue', url);
}

function removeMedia(url: string): void {
  const next = gallery.value.filter((item) => item !== url);
  const nextCover =
    props.modelValue === url ? (next[0] ?? '') : props.modelValue;
  emitGalleryUpdate(next, nextCover);
}

function handleManualInput(raw: string): void {
  const trimmed = raw.trim();
  const next = [...gallery.value];
  if (trimmed && !next.includes(trimmed)) {
    next.unshift(trimmed);
  }
  emitGalleryUpdate(next, raw);
}

async function uploadFiles(files: File[]): Promise<void> {
  if (!files.length) return;

  uploadError.value = '';
  isUploading.value = true;
  const uploadedUrls: string[] = [];
  const errors: string[] = [];

  try {
    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      if (!file) continue;
      uploadProgress.value =
        files.length > 1 ? `Mengunggah ${i + 1}/${files.length}...` : 'Mengunggah...';
      try {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch('/v1/uploads', {
          method: 'POST',
          body: formData
        });
        const data = (await res.json().catch(() => null)) as {
          url?: string;
          message?: string;
        } | null;
        if (!res.ok || !data?.url) {
          throw new Error(data?.message ?? `Gagal mengunggah ${file.name}.`);
        }
        uploadedUrls.push(data.url);
      } catch (err) {
        errors.push(
          err instanceof Error ? err.message : `Gagal mengunggah ${file.name}.`
        );
      }
    }

    if (uploadedUrls.length > 0) {
      const next = [...gallery.value];
      for (const url of uploadedUrls) {
        if (!next.includes(url)) next.push(url);
      }
      const nextCover = props.modelValue?.trim()
        ? props.modelValue
        : uploadedUrls[0];
      emitGalleryUpdate(next, nextCover);
    }

    if (errors.length > 0) {
      uploadError.value = errors[0] ?? '';
    }
  } finally {
    isUploading.value = false;
    uploadProgress.value = '';
  }
}

async function handleFileChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  input.value = '';
  await uploadFiles(files);
}

async function handleDrop(event: DragEvent): Promise<void> {
  isDragging.value = false;
  if (isUploading.value) return;
  const files = Array.from(event.dataTransfer?.files ?? []);
  await uploadFiles(files);
}
</script>

<template>
  <div class="cms-field">
    <div class="upload-head">
      <label>{{ label }}</label>
      <span v-if="gallery.length > 1" class="upload-hint">
        Klik item untuk memilih Cover ({{ gallery.length }} file)
      </span>
    </div>

    <input
      ref="fileInputRef"
      type="file"
      multiple
      accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
      hidden
      @change="handleFileChange"
    />

    <div
      class="upload-dropzone"
      :class="{ 'is-dragging': isDragging }"
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="handleDrop"
      @click="fileInputRef?.click()"
    >
      <div class="upload-dropzone__icon">
        <i
          :class="isUploading ? 'ri-loader-4-line ri-spin' : 'ri-upload-cloud-2-line'"
          aria-hidden="true"
        ></i>
      </div>
      <p class="upload-dropzone__title">
        {{ isUploading ? uploadProgress : 'Choose a file or drag & drop it here.' }}
      </p>
      <p class="upload-dropzone__sub">
        JPEG, PNG, WEBP, GIF, MP4, and WEBM formats, up to 15 MB.
      </p>
      <button
        type="button"
        class="upload-dropzone__btn"
        :disabled="isUploading"
        @click.stop="fileInputRef?.click()"
      >
        {{ isUploading ? uploadProgress : 'Browse File' }}
      </button>
    </div>

    <div v-if="gallery.length" class="media-gallery">
      <div
        v-for="url in gallery"
        :key="url"
        class="media-item"
        :class="{ 'is-cover': modelValue === url, 'is-video': isVideoMedia(url) }"
        @click="handleMediaItemClick(url)"
      >
        <div v-if="isVideoMedia(url)" class="media-item__video-wrap">
          <video
            :src="url"
            muted
            playsinline
            preload="metadata"
            class="media-item__video"
          ></video>
          <button
            type="button"
            class="media-item__play"
            title="Preview video"
            aria-label="Preview video"
            @click.stop="handleMediaPreview(url)"
          >
            <i class="ri-play-fill" aria-hidden="true"></i>
          </button>
        </div>
        <AppThumb v-else :src="url" :alt="label" size="md" class="media-item__thumb" />
        <button
          type="button"
          class="media-item__remove"
          title="Hapus media"
          aria-label="Hapus media"
          @click.stop="removeMedia(url)"
        >
          <i class="ri-close-line" aria-hidden="true"></i>
        </button>
        <span
          class="media-item__badge"
          :class="{ 'is-active': modelValue === url }"
        >
          <i
            :class="modelValue === url ? 'ri-star-fill' : 'ri-star-line'"
            aria-hidden="true"
          ></i>
          Cover
        </span>
      </div>

      <button
        type="button"
        class="media-add-card"
        :disabled="isUploading"
        @click="fileInputRef?.click()"
      >
        <div class="media-add-card__icon-box">
          <i
            :class="isUploading ? 'ri-loader-4-line ri-spin' : 'ri-image-add-line'"
            aria-hidden="true"
          ></i>
        </div>
        <span class="media-add-card__label">
          {{ isUploading ? uploadProgress : 'Add Photo - Video' }}
        </span>
      </button>
    </div>

    <span v-if="uploadError" class="upload-err">{{ uploadError }}</span>

    <Teleport to="body">
      <div
        v-if="previewVideoUrl"
        class="media-video-modal-backdrop"
        @click.self="previewVideoUrl = null"
      >
        <div class="media-video-modal-card">
          <button
            type="button"
            class="media-video-modal-close"
            aria-label="Tutup preview"
            @click="previewVideoUrl = null"
          >
            <i class="ri-close-line" aria-hidden="true"></i>
          </button>
          <video
            :src="previewVideoUrl"
            controls
            autoplay
            loop
            playsinline
            class="media-video-modal-player"
          ></video>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.upload-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.upload-hint {
  font-size: 11px;
  color: var(--text-muted);
}

.upload-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.upload-input {
  flex: 1;
  min-width: 0;
}

.upload-dropzone {
  margin-top: 8px;
  padding: 15px 10px;
  border: 1.5px dashed var(--border-default);
  border-radius: var(--radius-md);
  background: var(--surface-elevated);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 6px;
  cursor: pointer;
  transition: border-color 0.16s ease, background-color 0.16s ease;
}

.upload-dropzone:hover,
.upload-dropzone.is-dragging {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.upload-dropzone__icon {
  font-size: 26px;
  line-height: 1;
  color: var(--text-secondary);
  margin-bottom: 2px;
}

.upload-dropzone__title {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

.upload-dropzone__sub {
  margin: 0 0 6px;
  font-size: 10px;
  color: var(--text-secondary);
}

.upload-dropzone__btn {
  padding: 6px 16px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-default);
  background: var(--surface);
  color: var(--text-primary);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.upload-dropzone__btn:hover:not(:disabled) {
  border-color: var(--accent);
  background: var(--surface-card-hover);
}

.upload-dropzone__btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.media-gallery {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
  gap: 10px;
  margin-top: 8px;
}

.media-item {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 6px 6px 8px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-default);
  background: var(--surface);
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.media-item:hover {
  border-color: var(--border-strong);
}

.media-item.is-cover {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.media-item__thumb {
  width: 100% !important;
  height: auto !important;
  aspect-ratio: 1 / 1;
}

.media-item__thumb :deep(img),
.media-item__thumb :deep(video) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.media-item__remove {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 1px solid var(--border-default);
  background: rgba(15, 20, 25, 0.88);
  color: var(--text-primary);
  display: grid;
  place-items: center;
  font-size: 12px;
  cursor: pointer;
  z-index: 2;
}

.media-item__remove:hover {
  background: var(--danger);
  border-color: var(--danger);
  color: #fff;
}

.media-item__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
  white-space: nowrap;
}

.media-item__badge.is-active {
  color: var(--accent-bright);
}

.media-add-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 6px 8px;
  border-radius: var(--radius-sm);
  border: 1px dashed var(--border-strong, var(--border-default));
  background: var(--surface);
  color: var(--text-secondary);
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

.media-add-card:hover:not(:disabled) {
  border-color: var(--accent);
  background: var(--accent-soft);
  color: var(--accent-bright);
}

.media-add-card:disabled {
  opacity: 0.65;
  cursor: wait;
}

.media-add-card__icon-box {
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: var(--radius-sm);
  background: var(--surface-elevated);
  display: grid;
  place-items: center;
  font-size: 24px;
  color: var(--text-muted);
  transition: color 0.15s ease;
}

.media-add-card:hover:not(:disabled) .media-add-card__icon-box {
  color: var(--accent-bright);
}

.media-add-card__label {
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1.2;
  text-align: center;
}

.upload-err {
  font-size: 11px;
  color: var(--danger);
}

.media-item__video-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  background: #0d1013;
  border-radius: inherit;
  overflow: hidden;
}

.media-item__video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.media-item__play {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1.5px solid rgba(255, 255, 255, 0.75);
  background: rgba(15, 23, 20, 0.72);
  backdrop-filter: blur(4px);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  cursor: pointer;
  z-index: 2;
  transition: transform 0.15s ease, background 0.15s ease;
}

.media-item__play:hover {
  transform: translate(-50%, -50%) scale(1.08);
  background: #2eb872;
  border-color: #2eb872;
}

.media-video-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: rgba(0, 0, 0, 0.78);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.media-video-modal-card {
  position: relative;
  width: 100%;
  max-width: 420px;
  border-radius: 16px;
  overflow: hidden;
  background: #0d1013;
  border: 1px solid rgba(255, 255, 255, 0.14);
}

.media-video-modal-close {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 2;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: rgba(0, 0, 0, 0.65);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.media-video-modal-player {
  width: 100%;
  max-height: 78vh;
  display: block;
}
</style>
