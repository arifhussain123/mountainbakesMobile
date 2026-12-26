import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../queryKeys';
import { storeService } from '../services';
import type { StorePoAction, StorePoInput, StorePoStatus, StorePurchaseOrderQuery, StoreReceiptInput, StoreSupplierInput } from '../storeTypes';

/**
 * Dry Items Store (Suppliers, Purchase orders). Every write refreshes the
 * whole `store` root, on error too: a refusal usually means the order moved
 * under a stale screen.
 */

/** The count-only query behind the "waiting for Admin" badge. */
export const STORE_ORDERS_WAITING_QUERY: { status: StorePoStatus[]; limit: number } = { status: ['pending_approval'], limit: 1 };

export function useStoreMe() {
  return useQuery({ queryKey: queryKeys.storeMe(), queryFn: storeService.getMe });
}

export function useStoreSuppliers(includeInactive = false, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.storeSuppliers(includeInactive),
    queryFn: () => storeService.listSuppliers(includeInactive),
    enabled: options?.enabled ?? true,
  });
}

export function useStoreSupplierHistory(id: string) {
  return useQuery({ queryKey: queryKeys.storeSupplierHistory(id), queryFn: () => storeService.getSupplierHistory(id) });
}

export function useStorePurchaseOrders(query: StorePurchaseOrderQuery) {
  return useQuery({
    queryKey: queryKeys.storePurchaseOrders(query),
    queryFn: () => storeService.listPurchaseOrders(query),
    placeholderData: keepPreviousData,
  });
}

export function useStorePurchaseOrder(id: string) {
  return useQuery({ queryKey: queryKeys.storePurchaseOrder(id), queryFn: () => storeService.getPurchaseOrder(id) });
}

export function useStorePlanItems() {
  return useQuery({ queryKey: queryKeys.storePlanItems(), queryFn: storeService.listPlanItems });
}

export function useStorePackages() {
  return useQuery({ queryKey: queryKeys.storePackages(), queryFn: storeService.listPackages });
}

function useStoreMutation<TVars, TOut>(mutationFn: (vars: TVars) => Promise<TOut>) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.storeRoot() }) });
}

export function useSaveStoreSupplier() {
  return useStoreMutation((v: { id: string | null; input: StoreSupplierInput }) => storeService.saveSupplier(v.id, v.input));
}

export function useCreateStorePurchaseOrder() {
  return useStoreMutation((v: { input: StorePoInput; requestId: string }) => storeService.createPurchaseOrder(v.input, v.requestId));
}

export function useActOnStorePurchaseOrder() {
  return useStoreMutation((v: { id: string; action: StorePoAction; reason: string | null }) => storeService.actOnPurchaseOrder(v.id, v.action, v.reason));
}

export function useReceiveStoreOrder() {
  return useStoreMutation((v: { input: StoreReceiptInput; requestId: string }) => storeService.receive(v.input, v.requestId));
}
