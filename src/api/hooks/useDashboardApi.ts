import { useQuery } from '@tanstack/react-query';
import { LIVE_STALE_TIME_MS, SUMMARY_STALE_TIME_MS } from '../queryClient';
import { queryKeys } from '../queryKeys';
import { getBusinessDayBounds } from '../businessDate';
import { dashboardService, expenseService, salesService } from '../services';
import type { Order, ReportPeriod } from '../types';

export function useReportSummary(period: ReportPeriod, from?: string, to?: string) {
  return useQuery({
    queryKey: queryKeys.reportSummary(period, from, to),
    queryFn: () => dashboardService.getReportSummary(period, from, to),
    staleTime: SUMMARY_STALE_TIME_MS,
  });
}

export function useSalesAnalytics(from: string, to: string, compare = false, topLimit = 5) {
  return useQuery({
    queryKey: queryKeys.salesAnalytics(from, to, compare, topLimit),
    queryFn: () => dashboardService.getSalesAnalytics(from, to, topLimit, compare),
    staleTime: LIVE_STALE_TIME_MS,
  });
}

/** The most rows the server's database layer returns to one read. */
const ORDERS_PER_READ = 1000;

/** What the sales-by-hour graph reads of an order. */
export type DayOrder = Pick<Order, 'createdAt' | 'status' | 'paymentMethod' | 'grandTotal'>;

/**
 * Every order of one business day of the caller's branch, for the sales-by-hour
 * graph: the only dashboard figure the API has no total for. Read on from the
 * oldest order until a short answer comes back, because one read stops at
 * `ORDERS_PER_READ` without saying so. Null date = off.
 */
export function useDayOrders(date: string | null) {
  return useQuery({
    queryKey: queryKeys.dayOrders(date ?? ''),
    queryFn: async (): Promise<DayOrder[]> => {
      const { from, to: end } = getBusinessDayBounds(date!);
      const seen = new Map<string, Order>();
      let to = end;
      for (;;) {
        const { orders } = await salesService.listOrders({ from, to });
        const before = seen.size;
        orders.forEach((o) => seen.set(o.id, o));
        if (orders.length < ORDERS_PER_READ || seen.size === before) break;
        to = orders[orders.length - 1].createdAt;
      }
      return [...seen.values()].map(({ createdAt, status, paymentMethod, grandTotal }) => ({ createdAt, status, paymentMethod, grandTotal }));
    },
    enabled: !!date,
    staleTime: LIVE_STALE_TIME_MS,
  });
}

/** The caller's branch expenses from a business date on, summed in the database by day and category. */
export function useExpensesByDay(from: string) {
  return useQuery({
    queryKey: queryKeys.expensesByDay(from),
    queryFn: () => expenseService.getExpensesByDay(from),
    staleTime: LIVE_STALE_TIME_MS,
  });
}

export function useStockHistoryDay(date: string) {
  return useQuery({
    queryKey: queryKeys.stockHistoryDay(date),
    queryFn: () => dashboardService.getStockHistoryDay(date),
    staleTime: LIVE_STALE_TIME_MS,
  });
}

export function useStockHistorySeries(days: number) {
  return useQuery({
    queryKey: queryKeys.stockHistorySeries(days),
    queryFn: () => dashboardService.getStockHistorySeries(days),
    staleTime: LIVE_STALE_TIME_MS,
  });
}

/** Branch Stock History for a branch the caller names (super_admin) — the per-day series of one shop. */
export function useBranchStockHistorySeries(branchId: string | null, days: number) {
  return useQuery({
    queryKey: queryKeys.branchStockHistorySeries(branchId ?? '', days),
    queryFn: () => dashboardService.getStockHistorySeries(days, branchId!),
    enabled: !!branchId,
    staleTime: LIVE_STALE_TIME_MS,
  });
}
