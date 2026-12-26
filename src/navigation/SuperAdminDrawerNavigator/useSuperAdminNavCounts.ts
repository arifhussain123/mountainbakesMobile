import { STORE_ORDERS_WAITING_QUERY, getBusinessDate, useBackupHealth, useMessagingProvider, usePendingApprovals, useProductionBranchStock, useProductionOrders, useStorePurchaseOrders, useSuspiciousSignInCount } from '@/api';

/**
 * Keeps the queries behind Super Admin's badges (`computeSuperAdminBadges`) in
 * the cache from launch: demands waiting for Production, the branch stock
 * matrix, finance approvals, the messaging mode, today's suspicious sign-ins,
 * backup health and Store orders waiting for approval. Each is a query its screen will read too.
 */
export function useSuperAdminNavCounts(): void {
  useProductionOrders();
  useProductionBranchStock();
  usePendingApprovals();
  useMessagingProvider();
  useSuspiciousSignInCount(getBusinessDate());
  useBackupHealth();
  useStorePurchaseOrders(STORE_ORDERS_WAITING_QUERY);
}
