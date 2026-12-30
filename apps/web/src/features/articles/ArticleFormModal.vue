<script setup lang="ts">
import { reactive, watch } from 'vue';
import {
  ARTICLE_CATEGORIES,
  ARTICLE_STATUSES,
  type ArticleCategory,
  type ArticleItem,
  type ArticleStatus,
  type CreateArticleRequest
} from '@tamansatwa/shared';
import AppButton from '@/shared/components/AppButton.vue';
import AppImageUpload from '@/shared/components/AppImageUpload.vue';
import AppSelect from '@/shared/components/AppSelect.vue';
import AppSimpleEditor from '@/shared/components/AppSimpleEditor.vue';

const props = defineProps<{
  open: boolean;
  article?: ArticleItem | null;
  submitting: boolean;
  errorMessage: string | null;
}>();

const emit = defineEmits<{
  close: [];
  submit: [payload: CreateArticleRequest];
}>();

const CATEGORY_OPTIONS = ARTICLE_CATEGORIES.map((c) => ({
  value: c,
  label:
    c === 'satwa'
      ? 'Satwa'
      : c === 'tanaman'
        ? 'Tanaman'
        : c === 'perawatan'
          ? 'Perawatan'
          : c === 'adopsi'
            ? 'Adopsi'
            : 'Aquascape'
}));

const STATUS_OPTIONS = ARTICLE_STATUSES.map((s) => ({
  value: s,
  label: s === 'published' ? 'Published' : 'Draft'
}));

const form = reactive({
  title: '',
  category: 'satwa' as ArticleCategory,
  author: 'Redaksi TamanSatwa',
  published_at: new Date().toISOString().slice(0, 10),
  status: 'published' as ArticleStatus,
  cover_url: 'images/articles/article-1.jpg',
  excerpt: '',
  content: ''
});

watch(
  () => [props.open, props.article] as const,
  ([isOpen, item]) => {
    if (!isOpen) return;
    if (item) {
      form.title = item.title;
      form.category = item.category;
      form.author = item.author;
      form.published_at = item.published_at ? item.published_at.slice(0, 10) : new Date().toISOString().slice(0, 10);
      form.status = item.status;
      form.cover_url = item.cover_url || 'images/articles/article-1.jpg';
      form.excerpt = item.excerpt;
      form.content = item.content;
    } else {
      form.title = '';
      form.category = 'satwa';
      form.author = 'Redaksi TamanSatwa';
      form.published_at = new Date().toISOString().slice(0, 10);
      form.status = 'published';
      form.cover_url = 'images/articles/article-1.jpg';
      form.excerpt = '';
      form.content = '';
    }
  },
  { immediate: true }
);

function handleSubmit() {
  const pubIso = form.published_at
    ? new Date(`${form.published_at}T09:00:00.000Z`).toISOString()
    : new Date().toISOString();

  emit('submit', {
    title: form.title.trim(),
    category: form.category,
    author: form.author.trim() || 'Redaksi TamanSatwa',
    published_at: pubIso,
    status: form.status,
    cover_url: form.cover_url.trim() || 'images/articles/article-1.jpg',
    excerpt: form.excerpt.trim(),
    content: form.content.trim()
  });
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="art-modal-backdrop" @click.self="$emit('close')">
      <div class="art-modal-card" role="dialog" aria-modal="true">
        <div class="art-modal-header">
          <h3>{{ article ? 'Edit Artikel' : 'Tambah Artikel Baru' }}</h3>
          <button type="button" class="art-modal-close" aria-label="Tutup" @click="$emit('close')">
            <i class="ri-close-line"></i>
          </button>
        </div>

        <form class="art-form" @submit.prevent="handleSubmit">
          <div v-if="errorMessage" class="art-form-err">{{ errorMessage }}</div>

          <label class="art-field">
            <span>Judul Artikel (SEO)</span>
            <input v-model="form.title" type="text" required minlength="6" maxlength="200" placeholder="Judul menarik seputar satwa atau tanaman..." />
          </label>

          <div class="art-form-grid">
            <label class="art-field">
              <span>Kategori</span>
              <AppSelect v-model="form.category" :options="CATEGORY_OPTIONS" />
            </label>
            <label class="art-field">
              <span>Status</span>
              <AppSelect v-model="form.status" :options="STATUS_OPTIONS" />
            </label>
          </div>

          <div class="art-form-grid">
            <label class="art-field">
              <span>Author</span>
              <input v-model="form.author" type="text" required minlength="2" maxlength="100" placeholder="Nama penulis" />
            </label>
            <label class="art-field">
              <span>Tanggal Publish</span>
              <input v-model="form.published_at" type="date" required />
            </label>
          </div>

          <AppImageUpload v-model="form.cover_url" label="Ilustrasi / Cover Artikel" />

          <label class="art-field">
            <span>Ringkasan (Excerpt SEO)</span>
            <textarea v-model="form.excerpt" rows="2" required minlength="10" maxlength="400" placeholder="Ringkasan singkat 1–2 kalimat..."></textarea>
          </label>

          <div class="art-field art-editor-field">
            <span>Isi Artikel</span>
            <AppSimpleEditor
              v-model="form.content"
              :rows="14"
              :max-length="20000"
              required
              placeholder="Tulis konten artikel lengkap di sini..."
            />
          </div>

          <div class="art-form-actions">
            <AppButton type="button" variant="ghost" @click="$emit('close')">Batal</AppButton>
            <AppButton type="submit" :loading="submitting">
              {{ article ? 'Simpan Perubahan' : 'Publikasikan Artikel' }}
            </AppButton>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.art-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(0, 0, 0, 0.72);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.art-modal-card {
  width: 100%;
  max-width: 760px;
  max-height: 92vh;
  overflow-y: auto;
  background: #181c20;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 20px 22px;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55);
}

.art-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.art-modal-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: #f8fafc;
}

.art-modal-close {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: transparent;
  color: #cbd5e1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  cursor: pointer;
}

.art-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.art-form-err {
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(239, 68, 68, 0.14);
  border: 1px solid rgba(239, 68, 68, 0.35);
  color: #fca5a5;
  font-size: 13px;
}

.art-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.art-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 500;
  color: #cbd5e1;
}

.art-field input,
.art-field textarea {
  width: 100%;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: #14181b;
  color: #f8fafc;
  font-size: 13.5px;
  font-family: inherit;
}

.art-field textarea {
  resize: vertical;
  line-height: 1.55;
}

.art-editor-field :deep(textarea),
.art-editor-field :deep(.editor-preview) {
  min-height: 280px;
}

.art-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 6px;
}
</style>
