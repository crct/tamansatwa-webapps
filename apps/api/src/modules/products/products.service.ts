import crypto from 'node:crypto';
import { ProductSubcategorySchema } from '@tamansatwa/shared';
import { AppError } from '@/infra/errors.js';
import { getProductsDb } from './db.js';
import {
  findProductByIdOrSlug,
  findProductRows,
  findSoldCountsByProductIds,
  insertProductRow,
  softDeleteProductById,
  updateProductRowById,
  type ProductRow
} from './products.repository.js';
import type {
  CreateProductRequest,
  Product,
  ProductListQuery,
  ProductListResponse,
  UpdateProductRequest
} from './schemas.js';

export function serializeProduct(row: ProductRow, totalSold = 0): Product {
  const subParsed = ProductSubcategorySchema.safeParse(row.sub_category);
  return {
    id: row.id,
    slug: row.slug,
    sub_category: subParsed.success ? subParsed.data : 'makanan-kucing',
    title: row.title,
    description: row.description,
    image_url: row.image_url,
    unit_label: row.unit_label,
    location: row.location,
    price: row.price,
    stock: row.stock,
    likes_count: row.likes_count,
    total_sold: totalSold,
    is_active: row.is_active === 1,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

function createSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'produk'}-${suffix}`;
}

export function listProducts(query: ProductListQuery, allowInactive = false): ProductListResponse {
  const db = getProductsDb();
  const { rows, total } = findProductRows(db, query, allowInactive);
  const soldMap = findSoldCountsByProductIds(
    db,
    rows.map((r) => r.id)
  );
  return {
    items: rows.map((row) => serializeProduct(row, soldMap.get(row.id) ?? 0)),
    meta: {
      page: query.page,
      page_size: query.page_size,
      total,
      total_pages: Math.ceil(total / query.page_size)
    }
  };
}

export function getProductDetail(idOrSlug: string, allowInactive = false): Product {
  const row = findProductByIdOrSlug(getProductsDb(), idOrSlug);
  if (!row || (!allowInactive && row.is_active !== 1)) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Produk tidak ditemukan.');
  }
  return serializeProduct(row);
}

export function createProduct(input: CreateProductRequest): Product {
  const db = getProductsDb();
  const now = new Date().toISOString();
  const id = `toko-${crypto.randomBytes(4).toString('hex')}`;
  const slug = createSlug(input.title);

  insertProductRow(db, {
    id,
    slug,
    sub_category: input.sub_category,
    title: input.title,
    description: input.description,
    image_url: input.image_url,
    unit_label: input.unit_label,
    location: input.location,
    price: input.price,
    stock: input.stock,
    likes_count: 0,
    is_active: input.is_active ? 1 : 0,
    deleted_at: null,
    created_at: now,
    updated_at: now
  });

  return getProductDetail(id, true);
}

export function updateProduct(
  id: string,
  input: UpdateProductRequest
): { before: Product; after: Product } {
  const db = getProductsDb();
  const existing = findProductByIdOrSlug(db, id);
  if (!existing) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Produk tidak ditemukan.');
  }
  const before = serializeProduct(existing);
  const now = new Date().toISOString();

  updateProductRowById(db, existing.id, {
    ...(input.sub_category !== undefined ? { sub_category: input.sub_category } : {}),
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.image_url !== undefined ? { image_url: input.image_url } : {}),
    ...(input.unit_label !== undefined ? { unit_label: input.unit_label } : {}),
    ...(input.location !== undefined ? { location: input.location } : {}),
    ...(input.price !== undefined ? { price: input.price } : {}),
    ...(input.stock !== undefined ? { stock: input.stock } : {}),
    ...(input.is_active !== undefined ? { is_active: input.is_active ? 1 : 0 } : {}),
    updated_at: now
  });

  const after = getProductDetail(existing.id, true);
  return { before, after };
}

export function deleteProduct(id: string): { before: Product } {
  const db = getProductsDb();
  const existing = findProductByIdOrSlug(db, id);
  if (!existing) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Produk tidak ditemukan.');
  }
  const before = serializeProduct(existing);
  softDeleteProductById(db, existing.id, new Date().toISOString());
  return { before };
}
