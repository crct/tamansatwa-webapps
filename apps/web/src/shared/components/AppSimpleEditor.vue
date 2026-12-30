<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { sanitizeRichHtml } from '@/shared/utils/sanitize-html';

const props = withDefaults(
  defineProps<{
    modelValue: string;
    placeholder?: string;
    rows?: number;
    maxLength?: number;
    required?: boolean;
    disabled?: boolean;
  }>(),
  {
    placeholder: 'Tulis deskripsi di sini...',
    rows: 5,
    maxLength: 2000,
    required: false,
    disabled: false,
  }
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const textareaRef = ref<HTMLTextAreaElement | null>(null);
const imageInputRef = ref<HTMLInputElement | null>(null);
const isPreview = ref(false);
const isUploadingImage = ref(false);
const uploadError = ref('');

function updateValue(next: string): void {
  emit('update:modelValue', next);
}

function triggerImageUpload(): void {
  uploadError.value = '';
  imageInputRef.value?.click();
}

async function handleInlineImageUpload(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;

  uploadError.value = '';
  isUploadingImage.value = true;
  try {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/v1/uploads', {
      method: 'POST',
      body: formData
    });
    const data = (await res.json().catch(() => null)) as { url?: string; message?: string } | null;
    if (!res.ok || !data?.url) {
      throw new Error(data?.message ?? 'Gagal mengunggah gambar.');
    }

    if (isPreview.value) isPreview.value = false;
    await nextTick();
    const el = textareaRef.value;
    const altText = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Ilustrasi artikel';
    const snippet = `\n\n![${altText}](${data.url})\n\n`;
    const current = props.modelValue || '';
    if (el) {
      const start = el.selectionStart ?? current.length;
      const end = el.selectionEnd ?? current.length;
      const next = `${current.slice(0, start)}${snippet}${current.slice(end)}`;
      updateValue(next);
      await nextTick();
      el.focus();
      const caret = start + snippet.length;
      el.setSelectionRange(caret, caret);
    } else {
      updateValue(`${current}${snippet}`);
    }
  } catch (err) {
    uploadError.value = err instanceof Error ? err.message : 'Gagal mengunggah gambar.';
  } finally {
    isUploadingImage.value = false;
  }
}

async function wrapSelection(prefix: string, suffix: string, fallbackText: string): Promise<void> {
  if (isPreview.value) isPreview.value = false;
  await nextTick();
  const el = textareaRef.value;
  if (!el) return;

  const start = el.selectionStart ?? 0;
  const end = el.selectionEnd ?? 0;
  const current = props.modelValue || '';
  const selected = current.slice(start, end) || fallbackText;
  const next = `${current.slice(0, start)}${prefix}${selected}${suffix}${current.slice(end)}`;
  updateValue(next);

  await nextTick();
  el.focus();
  el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
}

async function prefixLines(type: 'ul' | 'ol' | 'quote'): Promise<void> {
  if (isPreview.value) isPreview.value = false;
  await nextTick();
  const el = textareaRef.value;
  if (!el) return;

  const start = el.selectionStart ?? 0;
  const end = el.selectionEnd ?? 0;
  const current = props.modelValue || '';
  const lineStart = current.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  const rawLineEnd = current.indexOf('\n', end);
  const lineEnd = rawLineEnd === -1 ? current.length : rawLineEnd;

  const block = current.slice(lineStart, lineEnd);
  const lines = (block || 'Poin baru').split('\n');
  const formatted = lines
    .map((line, index) => {
      const clean = line.replace(/^(\s*([-*]|\d+\.|>)\s+)/, '');
      if (type === 'ul') return `- ${clean}`;
      if (type === 'ol') return `${index + 1}. ${clean}`;
      return `> ${clean}`;
    })
    .join('\n');

  const next = `${current.slice(0, lineStart)}${formatted}${current.slice(lineEnd)}`;
  updateValue(next);

  await nextTick();
  el.focus();
  el.setSelectionRange(lineStart, lineStart + formatted.length);
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const previewHtml = computed(() => {
  const escaped = escapeHtml(props.modelValue || '');
  if (!escaped.trim()) {
    return '<p class="editor-empty">Belum ada deskripsi.</p>';
  }
  const lines = escaped.split('\n');
  const blocks: string[] = [];
  let listMode: 'ul' | 'ol' | null = null;

  const formatInline = (text: string) =>
    text
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>');

  const closeList = () => {
    if (listMode) {
      blocks.push(`</${listMode}>`);
      listMode = null;
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      closeList();
      continue;
    }
    if (/^[-*]\s+/.test(trimmed)) {
      if (listMode !== 'ul') {
        closeList();
        blocks.push('<ul>');
        listMode = 'ul';
      }
      blocks.push(`<li>${formatInline(trimmed.replace(/^[-*]\s+/, ''))}</li>`);
      continue;
    }
    if (/^\d+\.\s+/.test(trimmed)) {
      if (listMode !== 'ol') {
        closeList();
        blocks.push('<ol>');
        listMode = 'ol';
      }
      blocks.push(`<li>${formatInline(trimmed.replace(/^\d+\.\s+/, ''))}</li>`);
      continue;
    }
    closeList();
    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      const alt = imgMatch[1] || 'Ilustrasi artikel';
      const src = imgMatch[2] || '';
      blocks.push(
        `<figure class="editor-inline-figure"><img src="${src}" alt="${alt}" />${alt ? `<figcaption>${alt}</figcaption>` : ''}</figure>`
      );
    } else if (trimmed.startsWith('&gt; ')) {
      blocks.push(`<blockquote>${formatInline(trimmed.slice(5))}</blockquote>`);
    } else {
      blocks.push(`<p>${formatInline(trimmed)}</p>`);
    }
  }
  closeList();
  return blocks.join('');
});
</script>

<template>
  <div class="simple-editor">
    <div v-if="!disabled" class="simple-editor__toolbar">
      <div class="simple-editor__tools">
        <button
          type="button"
          class="editor-tool-btn"
          title="Tebal (Bold)"
          @click="wrapSelection('**', '**', 'teks tebal')"
        >
          <i class="ri-bold" aria-hidden="true"></i>
        </button>
        <button
          type="button"
          class="editor-tool-btn"
          title="Miring (Italic)"
          @click="wrapSelection('*', '*', 'teks miring')"
        >
          <i class="ri-italic" aria-hidden="true"></i>
        </button>
        <span class="editor-divider"></span>
        <button
          type="button"
          class="editor-tool-btn"
          title="Daftar Poin"
          @click="prefixLines('ul')"
        >
          <i class="ri-list-unordered" aria-hidden="true"></i>
        </button>
        <button
          type="button"
          class="editor-tool-btn"
          title="Daftar Bernomor"
          @click="prefixLines('ol')"
        >
          <i class="ri-list-ordered" aria-hidden="true"></i>
        </button>
        <button
          type="button"
          class="editor-tool-btn"
          title="Kutipan"
          @click="prefixLines('quote')"
        >
          <i class="ri-double-quotes-l" aria-hidden="true"></i>
        </button>
        <span class="editor-divider"></span>
        <button
          type="button"
          class="editor-tool-btn editor-tool-btn--img"
          title="Sisipkan Gambar di Tengah Artikel"
          :disabled="isUploadingImage"
          @click="triggerImageUpload"
        >
          <i :class="isUploadingImage ? 'ri-loader-4-line' : 'ri-image-add-line'" aria-hidden="true"></i>
          <span>{{ isUploadingImage ? 'Mengunggah...' : 'Sisipkan Gambar' }}</span>
        </button>
        <input
          ref="imageInputRef"
          type="file"
          accept="image/*"
          hidden
          @change="handleInlineImageUpload"
        />
      </div>

      <button
        type="button"
        class="editor-mode-btn"
        :class="{ 'is-active': isPreview }"
        @click="isPreview = !isPreview"
      >
        <i :class="isPreview ? 'ri-edit-line' : 'ri-eye-line'" aria-hidden="true"></i>
        <span>{{ isPreview ? 'Edit' : 'Preview' }}</span>
      </button>
    </div>

    <textarea
      v-if="!isPreview"
      ref="textareaRef"
      :value="modelValue"
      :rows="rows"
      :maxlength="maxLength"
      :placeholder="placeholder"
      :required="required"
      :disabled="disabled"
      class="simple-editor__input"
      @input="updateValue(($event.target as HTMLTextAreaElement).value)"
    ></textarea>

    <div v-else class="simple-editor__preview" v-html="sanitizeRichHtml(previewHtml)"></div>
    <p v-if="uploadError" class="editor-upload-error">{{ uploadError }}</p>

    <div class="simple-editor__footer">
      <span>Mendukung format **tebal**, *miring*, dan daftar poin</span>
      <span>{{ modelValue.length }} / {{ maxLength }}</span>
    </div>
  </div>
</template>

<style scoped>
.simple-editor {
  border: 1px solid var(--border-default);
  border-radius: var(--radius-sm);
  background: var(--surface-elevated);
  overflow: hidden;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}

.simple-editor:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.simple-editor__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px;
  background: var(--surface);
  border-bottom: 1px solid var(--border-subtle);
}

.simple-editor__tools {
  display: flex;
  align-items: center;
  gap: 4px;
}

.editor-tool-btn {
  width: 28px;
  height: 28px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--text-secondary);
  display: grid;
  place-items: center;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease;
}

.editor-tool-btn:hover {
  background: var(--surface-elevated);
  border-color: var(--border-default);
  color: var(--text-primary);
}

.editor-divider {
  width: 1px;
  height: 16px;
  background: var(--border-subtle);
  margin: 0 2px;
}

.editor-mode-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid var(--border-default);
  background: var(--surface-elevated);
  color: var(--text-secondary);
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
}

.editor-mode-btn:hover,
.editor-mode-btn.is-active {
  color: var(--accent-bright);
  border-color: var(--accent-border);
  background: var(--accent-soft);
}

.simple-editor__input {
  width: 100%;
  min-height: 112px;
  padding: 10px 12px;
  border: none;
  background: transparent;
  color: var(--text-primary);
  font-size: 12.5px;
  line-height: 1.55;
  resize: vertical;
  outline: none;
  display: block;
}

.simple-editor__preview {
  min-height: 112px;
  max-height: 220px;
  overflow-y: auto;
  padding: 10px 12px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--text-primary);
}

.simple-editor__preview :deep(p),
.simple-editor__preview :deep(ul),
.simple-editor__preview :deep(ol),
.simple-editor__preview :deep(blockquote) {
  margin: 0 0 8px;
}

.simple-editor__preview :deep(ul),
.simple-editor__preview :deep(ol) {
  padding-left: 18px;
}

.simple-editor__preview :deep(blockquote) {
  padding-left: 10px;
  border-left: 2px solid var(--accent);
  color: var(--text-secondary);
}

.simple-editor__preview :deep(.editor-empty) {
  color: var(--text-muted);
}

.editor-tool-btn--img {
  display: inline-flex !important;
  flex-direction: row !important;
  align-items: center !important;
  justify-content: center !important;
  width: auto !important;
  height: 28px !important;
  padding: 0 10px !important;
  gap: 5px;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  color: #4ade80 !important;
  background: rgba(46, 184, 114, 0.12) !important;
  border-color: rgba(46, 184, 114, 0.3) !important;
}

.editor-tool-btn--img i {
  font-size: 14px;
  line-height: 1;
}

.editor-tool-btn--img:hover:not(:disabled) {
  background: rgba(46, 184, 114, 0.22) !important;
}

.editor-upload-error {
  margin: 0;
  padding: 6px 12px;
  font-size: 12px;
  color: #fca5a5;
  background: rgba(239, 68, 68, 0.12);
  border-top: 1px solid rgba(239, 68, 68, 0.25);
}

.simple-editor__preview :deep(.editor-inline-figure) {
  margin: 10px 0;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: #101316;
}

.simple-editor__preview :deep(.editor-inline-figure img) {
  width: 100%;
  max-height: 320px;
  object-fit: cover;
  display: block;
}

.simple-editor__preview :deep(.editor-inline-figure figcaption) {
  padding: 6px 10px;
  font-size: 11.5px;
  color: #94a3b8;
  text-align: center;
}

.simple-editor__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 5px 10px;
  border-top: 1px solid var(--border-subtle);
  background: var(--surface);
  font-size: 10px;
  color: var(--text-secondary);
}
</style>
