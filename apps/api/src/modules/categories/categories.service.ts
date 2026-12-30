import crypto from 'node:crypto';
import { CategoryScopeSchema } from '@tamansatwa/shared';
import { AppError } from '@/infra/errors.js';
import { getCategoriesDb } from './db.js';
import {
  findCategoryByIdOrSlug,
  findCategoryRows,
  insertCategoryRow,
  softDeleteCategoryById,
  updateCategoryRowById,
  type CategoryRow
} from './categories.repository.js';
import type {
  CategoryListQuery,
  CategoryListResponse,
  CreateCategoryRequest,
  MasterCategory,
  UpdateCategoryRequest
} from './schemas.js';

export function serializeCategory(row: CategoryRow): MasterCategory {
  const scopeParsed = CategoryScopeSchema.safeParse(row.scope);
  return {
    id: row.id,
    scope: scopeParsed.success ? scopeParsed.data : 'marketplace',
    slug: row.slug,
    name: row.name,
    parent_slug: row.parent_slug,
    icon_class: row.icon_class,
    sort_order: row.sort_order,
    is_active: row.is_active === 1,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

export function listCategories(query: CategoryListQuery, publicOnly = true): CategoryListResponse {
  const { rows, total } = findCategoryRows(getCategoriesDb(), query, publicOnly);
  return {
    items: rows.map(serializeCategory),
    meta: {
      page: query.page,
      page_size: query.page_size,
      total,
      total_pages: Math.ceil(total / query.page_size)
    }
  };
}

export function getCategoryDetail(id: string): MasterCategory {
  const row = findCategoryByIdOrSlug(getCategoriesDb(), id);
  if (!row) {
    throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Kategori tidak ditemukan.');
  }
  return serializeCategory(row);
}

export function createCategory(input: CreateCategoryRequest): MasterCategory {
  const db = getCategoriesDb();
  const duplicate = findCategoryByIdOrSlug(db, input.slug);
  if (duplicate) {
    throw new AppError(409, 'SLUG_EXISTS', 'Slug kategori sudah digunakan.');
  }
  const now = new Date().toISOString();
  const id = `cat-${crypto.randomBytes(4).toString('hex')}`;

  insertCategoryRow(db, {
    id,
    scope: input.scope,
    slug: input.slug,
    name: input.name,
    parent_slug: input.parent_slug ?? null,
    icon_class: input.icon_class,
    sort_order: input.sort_order,
    is_active: input.is_active ? 1 : 0,
    deleted_at: null,
    created_at: now,
    updated_at: now
  });

  return getCategoryDetail(id);
}

export function updateCategory(
  id: string,
  input: UpdateCategoryRequest
): { before: MasterCategory; after: MasterCategory } {
  const db = getCategoriesDb();
  const existing = findCategoryByIdOrSlug(db, id);
  if (!existing) {
    throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Kategori tidak ditemukan.');
  }
  const before = serializeCategory(existing);
  const now = new Date().toISOString();

  updateCategoryRowById(db, existing.id, {
    ...(input.scope !== undefined ? { scope: input.scope } : {}),
    ...(input.slug !== undefined ? { slug: input.slug } : {}),
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.parent_slug !== undefined ? { parent_slug: input.parent_slug } : {}),
    ...(input.icon_class !== undefined ? { icon_class: input.icon_class } : {}),
    ...(input.sort_order !== undefined ? { sort_order: input.sort_order } : {}),
    ...(input.is_active !== undefined ? { is_active: input.is_active ? 1 : 0 } : {}),
    updated_at: now
  });

  const after = getCategoryDetail(existing.id);
  return { before, after };
}

export function deleteCategory(id: string): { before: MasterCategory } {
  const db = getCategoriesDb();
  const existing = findCategoryByIdOrSlug(db, id);
  if (!existing) {
    throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Kategori tidak ditemukan.');
  }
  const before = serializeCategory(existing);
  softDeleteCategoryById(db, existing.id, new Date().toISOString());
  return { before };
}
