import { apiClient } from '../client';
import type {
  StoreLookup,
  StoreMe,
  StorePlanItem,
  StorePoAction,
  StorePoInput,
  StorePurchaseOrder,
  StorePurchaseOrderPage,
  StorePurchaseOrderQuery,
  StoreReceipt,
  StoreReceiptInput,
  StoreSupplier,
  StoreSupplierHistory,
  StoreSupplierInput,
} from '../storeTypes';

/**
 * Dry Items Store — `backend/src/routes/store.routes.ts`. A new order and a
 * delivery carry `requestId` (a UUID, the server's `clientRequestId`): the
 * same one on every retry, so a lost answer never saves twice.
 */
const BASE = '/store';
const path = (kind: 'suppliers' | 'purchase-orders', id: string) => `${BASE}/${kind}/${encodeURIComponent(id)}`;

export function getMe(): Promise<StoreMe> {
  return apiClient.get<StoreMe>(`${BASE}/me`);
}

export function listSuppliers(includeInactive: boolean): Promise<StoreSupplier[]> {
  return apiClient.get<StoreSupplier[]>(`${BASE}/suppliers`, includeInactive ? { includeInactive: 'true' } : undefined);
}

export function getSupplierHistory(id: string): Promise<StoreSupplierHistory> {
  return apiClient.get<StoreSupplierHistory>(`${path('suppliers', id)}/history`);
}

export function saveSupplier(id: string | null, input: StoreSupplierInput): Promise<StoreSupplier> {
  return id ? apiClient.put<StoreSupplier>(path('suppliers', id), input) : apiClient.post<StoreSupplier>(`${BASE}/suppliers`, input);
}

export function listPurchaseOrders({ status, limit }: StorePurchaseOrderQuery): Promise<StorePurchaseOrderPage> {
  return apiClient.get<StorePurchaseOrderPage>(`${BASE}/purchase-orders`, { status: status.join(','), limit });
}

export function getPurchaseOrder(id: string): Promise<StorePurchaseOrder> {
  return apiClient.get<StorePurchaseOrder>(path('purchase-orders', id));
}

export function createPurchaseOrder(input: StorePoInput, requestId: string): Promise<StorePurchaseOrder> {
  return apiClient.post<StorePurchaseOrder>(`${BASE}/purchase-orders`, { ...input, clientRequestId: requestId });
}

export function actOnPurchaseOrder(id: string, action: StorePoAction, reason: string | null): Promise<StorePurchaseOrder> {
  return apiClient.post<StorePurchaseOrder>(`${path('purchase-orders', id)}/action`, { action, reason });
}

export async function listPlanItems(): Promise<StorePlanItem[]> {
  return (await apiClient.get<{ items: StorePlanItem[] }>(`${BASE}/plan`)).items;
}

/** The packages goods are bought in (Bag, Carton, …). */
export async function listPackages(): Promise<string[]> {
  const all = await apiClient.get<StoreLookup[]>(`${BASE}/lookups`);
  return all.filter((l) => l.kind === 'purchase_unit' && l.isActive).map((l) => l.value);
}

export function receive(input: StoreReceiptInput, requestId: string): Promise<StoreReceipt> {
  return apiClient.post<StoreReceipt>(`${BASE}/receipts`, { ...input, clientRequestId: requestId }, { idempotencyKey: requestId });
}
