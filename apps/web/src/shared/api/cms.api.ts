import type {
  ActiveUsersStats,
  ArticleCategory,
  ArticleItem,
  ArticleListResponse,
  ArticleStatus,
  AuditListResponse,
  BannerListResponse,
  BannerPlacement,
  BroadcastNotification,
  CategoryListResponse,
  CategoryScope,
  ChatMessage,
  ChatThreadDetail,
  ChatThreadListResponse,
  CreateBannerRequest,
  CreateArticleRequest,
  CreateCategoryRequest,
  CreateEscrowRequest,
  CreateEventRequest,
  CreateListingRequest,
  CreateManagedUserRequest,
  CreateNotificationRequest,
  CreatePetspotRequest,
  CreateProductRequest,
  DashboardSummary,
  Escrow,
  EscrowListResponse,
  EscrowStatus,
  EscrowSummary,
  EventCategory,
  EventItem,
  EventListResponse,
  EventStatus,
  Listing,
  ListingListResponse,
  ManagedUser,
  ManagedUserListResponse,
  MasterCategory,
  NotificationListResponse,
  NotificationType,
  Order,
  OrderListResponse,
  OrderStatus,
  Petspot,
  PetspotListResponse,
  PetspotStatus,
  PetspotType,
  Product,
  ProductListResponse,
  ProductSubcategory,
  PromoBanner,
  ReportKind,
  ReportListResponse,
  ReportStatus,
  SendChatMessageRequest,
  StoreSettings,
  SupportReport,
  UpdateBannerRequest,
  UpdateArticleRequest,
  UpdateCategoryRequest,
  UpdateEscrowStatusRequest,
  UpdateEventRequest,
  UpdateListingRequest,
  UpdateManagedUserRequest,
  UpdateNotificationRequest,
  UpdateOrderItemsRequest,
  UpdateOrderStatusRequest,
  UpdatePetspotRequest,
  UpdateProductRequest,
  UpdateReportRequest,
  UpdateStoreSettingsRequest,
  UserRole
} from '@tamansatwa/shared';
import { apiRequest } from './http-client';
import { useAuthStore } from '@/shared/stores/auth.store';

export function fetchDashboardSummaryApi(month?: string): Promise<DashboardSummary> {
  const qs = month ? `?month=${encodeURIComponent(month)}` : '';
  return apiRequest<DashboardSummary>(`/dashboard/summary${qs}`);
}

export function fetchActiveUsersStatsApi(): Promise<ActiveUsersStats> {
  return apiRequest<ActiveUsersStats>('/dashboard/active-users');
}

export function fetchCmsProductsApi(params: {
  page: number;
  page_size: number;
  q?: string;
  sub_category?: ProductSubcategory;
}): Promise<ProductListResponse> {
  return apiRequest<ProductListResponse>('/products/cms', {
    query: { ...params, include_inactive: true }
  });
}

export function createProductApi(body: CreateProductRequest): Promise<Product> {
  return apiRequest<Product>('/products', { method: 'POST', body });
}

export function updateProductApi(id: string, body: UpdateProductRequest): Promise<Product> {
  return apiRequest<Product>(`/products/${encodeURIComponent(id)}`, { method: 'PATCH', body });
}

export function deleteProductApi(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/products/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export function fetchOrdersApi(params: {
  page: number;
  page_size: number;
  q?: string;
  status?: OrderStatus;
}): Promise<OrderListResponse> {
  return apiRequest<OrderListResponse>('/orders', { query: params });
}

export function updateOrderStatusApi(
  id: string,
  body: UpdateOrderStatusRequest
): Promise<Order> {
  return apiRequest<Order>(`/orders/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body
  });
}

export function updateOrderItemsApi(
  id: string,
  body: UpdateOrderItemsRequest
): Promise<Order> {
  return apiRequest<Order>(`/orders/${encodeURIComponent(id)}/items`, {
    method: 'PATCH',
    body
  });
}

export function fetchCmsListingsApi(params: {
  page: number;
  page_size: number;
  q?: string;
  status?: string;
}): Promise<ListingListResponse> {
  return apiRequest<ListingListResponse>('/listings/cms', { query: params });
}

export function updateListingApi(id: string, body: UpdateListingRequest): Promise<Listing> {
  return apiRequest<Listing>(`/listings/${encodeURIComponent(id)}`, { method: 'PATCH', body });
}

export function createListingApi(body: CreateListingRequest): Promise<Listing> {
  return apiRequest<Listing>('/listings', { method: 'POST', body });
}

export function deleteListingApi(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/listings/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export function fetchAuditLogsApi(params: {
  page: number;
  page_size: number;
  q?: string;
  resource_type?: string;
}): Promise<AuditListResponse> {
  return apiRequest<AuditListResponse>('/audit-logs', { query: params });
}

export function fetchEscrowSummaryApi(): Promise<EscrowSummary> {
  return apiRequest<EscrowSummary>('/escrows/summary');
}

export function fetchEscrowsApi(params: {
  page: number;
  page_size: number;
  q?: string;
  status?: EscrowStatus;
}): Promise<EscrowListResponse> {
  return apiRequest<EscrowListResponse>('/escrows', { query: params });
}

export function createEscrowApi(body: CreateEscrowRequest): Promise<Escrow> {
  return apiRequest<Escrow>('/escrows', { method: 'POST', body });
}

export function updateEscrowStatusApi(
  id: string,
  body: UpdateEscrowStatusRequest
): Promise<Escrow> {
  return apiRequest<Escrow>(`/escrows/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body
  });
}

export function fetchCmsPetspotsApi(params: {
  page: number;
  page_size: number;
  q?: string;
  spot_type?: PetspotType;
  status?: PetspotStatus;
}): Promise<PetspotListResponse> {
  return apiRequest<PetspotListResponse>('/petspots/cms', { query: params });
}

export function createPetspotApi(body: CreatePetspotRequest): Promise<Petspot> {
  return apiRequest<Petspot>('/petspots', { method: 'POST', body });
}

export function updatePetspotApi(id: string, body: UpdatePetspotRequest): Promise<Petspot> {
  return apiRequest<Petspot>(`/petspots/${encodeURIComponent(id)}`, { method: 'PATCH', body });
}

export function deletePetspotApi(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/petspots/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export function fetchCmsEventsApi(params: {
  page: number;
  page_size: number;
  q?: string;
  category?: EventCategory;
  status?: EventStatus;
}): Promise<EventListResponse> {
  return apiRequest<EventListResponse>('/events/cms', { query: params });
}

export function createEventApi(body: CreateEventRequest): Promise<EventItem> {
  return apiRequest<EventItem>('/events', { method: 'POST', body });
}

export function updateEventApi(id: string, body: UpdateEventRequest): Promise<EventItem> {
  return apiRequest<EventItem>(`/events/${encodeURIComponent(id)}`, { method: 'PATCH', body });
}

export function deleteEventApi(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/events/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export function fetchUsersApi(params: {
  page: number;
  page_size: number;
  q?: string;
  role_code?: UserRole;
  verified_only?: boolean;
}): Promise<ManagedUserListResponse> {
  return apiRequest<ManagedUserListResponse>('/users', { query: params });
}

export function createUserApi(body: CreateManagedUserRequest): Promise<ManagedUser> {
  return apiRequest<ManagedUser>('/users', { method: 'POST', body });
}

export function updateUserApi(id: string, body: UpdateManagedUserRequest): Promise<ManagedUser> {
  return apiRequest<ManagedUser>(`/users/${encodeURIComponent(id)}`, { method: 'PATCH', body });
}

export function deleteUserApi(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/users/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export function fetchCmsCategoriesApi(params: {
  page: number;
  page_size: number;
  q?: string;
  scope?: CategoryScope;
}): Promise<CategoryListResponse> {
  return apiRequest<CategoryListResponse>('/categories/cms', { query: params });
}

export function createCategoryApi(body: CreateCategoryRequest): Promise<MasterCategory> {
  return apiRequest<MasterCategory>('/categories', { method: 'POST', body });
}

export function updateCategoryApi(
  id: string,
  body: UpdateCategoryRequest
): Promise<MasterCategory> {
  return apiRequest<MasterCategory>(`/categories/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body
  });
}

export function deleteCategoryApi(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/categories/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export function fetchCmsBannersApi(params: {
  page: number;
  page_size: number;
  q?: string;
  placement?: BannerPlacement;
}): Promise<BannerListResponse> {
  return apiRequest<BannerListResponse>('/banners/cms', { query: params });
}

export function createBannerApi(body: CreateBannerRequest): Promise<PromoBanner> {
  return apiRequest<PromoBanner>('/banners', { method: 'POST', body });
}

export function updateBannerApi(id: string, body: UpdateBannerRequest): Promise<PromoBanner> {
  return apiRequest<PromoBanner>(`/banners/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body
  });
}

export function deleteBannerApi(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/banners/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export function fetchCmsNotificationsApi(params: {
  page: number;
  page_size: number;
  q?: string;
  notif_type?: NotificationType;
}): Promise<NotificationListResponse> {
  return apiRequest<NotificationListResponse>('/notifications/cms', { query: params });
}

export function createNotificationApi(
  body: CreateNotificationRequest
): Promise<BroadcastNotification> {
  return apiRequest<BroadcastNotification>('/notifications', { method: 'POST', body });
}

export function updateNotificationApi(
  id: string,
  body: UpdateNotificationRequest
): Promise<BroadcastNotification> {
  return apiRequest<BroadcastNotification>(`/notifications/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body
  });
}

export function deleteNotificationApi(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/notifications/${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
}

export function fetchReportsApi(params: {
  page: number;
  page_size: number;
  q?: string;
  kind?: ReportKind;
  status?: ReportStatus;
}): Promise<ReportListResponse> {
  return apiRequest<ReportListResponse>('/reports', { query: params });
}

export function updateReportApi(id: string, body: UpdateReportRequest): Promise<SupportReport> {
  return apiRequest<SupportReport>(`/reports/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body
  });
}

export function fetchStoreSettingsApi(): Promise<StoreSettings> {
  return apiRequest<StoreSettings>('/settings');
}

export function updateStoreSettingsApi(body: UpdateStoreSettingsRequest): Promise<StoreSettings> {
  return apiRequest<StoreSettings>('/settings', { method: 'PATCH', body });
}

export function fetchChatThreadsApi(params: {
  page: number;
  page_size: number;
  q?: string;
}): Promise<ChatThreadListResponse> {
  return apiRequest<ChatThreadListResponse>('/chats', { query: params });
}

export function fetchChatThreadDetailApi(
  id: string,
  opts?: { markRead?: boolean }
): Promise<ChatThreadDetail> {
  return apiRequest<ChatThreadDetail>(`/chats/${encodeURIComponent(id)}`, {
    query: opts?.markRead ? { mark_read: 'admin' } : undefined
  });
}

export function sendChatMessageApi(
  threadId: string,
  body: SendChatMessageRequest
): Promise<ChatMessage> {
  return apiRequest<ChatMessage>(`/chats/${encodeURIComponent(threadId)}/messages`, {
    method: 'POST',
    body
  });
}

export function sendChatTypingApi(
  threadId: string,
  body: { sender_role: 'buyer' | 'seller' | 'admin'; sender_name: string; is_typing: boolean }
): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(`/chats/${encodeURIComponent(threadId)}/typing`, {
    method: 'POST',
    body
  });
}

export function getChatStreamUrl(threadId: string): string {
  const base = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/v1';
  const token = useAuthStore().session?.access_token;
  const url = `${base}/chats/${encodeURIComponent(threadId)}/stream`;
  return token ? `${url}?token=${encodeURIComponent(token)}` : url;
}

export function fetchCmsArticlesApi(params: {
  page?: number;
  page_size?: number;
  q?: string;
  category?: ArticleCategory | '';
  status?: ArticleStatus | '';
}): Promise<ArticleListResponse> {
  return apiRequest<ArticleListResponse>('/articles/cms', {
    query: {
      page: params.page ?? 1,
      page_size: params.page_size ?? 20,
      q: params.q || undefined,
      category: params.category || undefined,
      status: params.status || undefined
    }
  });
}

export function createArticleApi(body: CreateArticleRequest): Promise<ArticleItem> {
  return apiRequest<ArticleItem>('/articles', {
    method: 'POST',
    body
  });
}

export function updateArticleApi(id: string, body: UpdateArticleRequest): Promise<ArticleItem> {
  return apiRequest<ArticleItem>(`/articles/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body
  });
}

export function deleteArticleApi(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/articles/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export type MediaSourceCode =
  | 'chat'
  | 'marketplace'
  | 'products'
  | 'orders'
  | 'escrows'
  | 'petspots'
  | 'articles'
  | 'banners'
  | 'events'
  | 'notifications'
  | 'users'
  | 'unused';

export interface MediaLibraryItem {
  folder: string;
  filename: string;
  url: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
  source: MediaSourceCode;
  source_label: string;
}

export function fetchMediaLibraryApi(): Promise<{ items: MediaLibraryItem[]; total: number }> {
  return apiRequest<{ items: MediaLibraryItem[]; total: number }>('/uploads');
}

export function deleteMediaLibraryApi(
  folder: string,
  filename: string
): Promise<{ deleted: boolean; url: string }> {
  return apiRequest<{ deleted: boolean; url: string }>(
    `/uploads/${encodeURIComponent(folder)}/${encodeURIComponent(filename)}`,
    { method: 'DELETE' }
  );
}
