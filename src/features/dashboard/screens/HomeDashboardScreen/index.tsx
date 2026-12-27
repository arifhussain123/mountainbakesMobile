import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, RefreshControl, ScrollView, Share, Text, View } from 'react-native';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import {
  getBusinessDate,
  getSalesAnalyticsExportCsv,
  useDayOrders,
  useExpensesByDay,
  useReportSummary,
  useSalesAnalytics,
  useStock,
  useStockHistoryDay,
  useStockHistorySeries,
  type DayOrder,
  type ReportSummary,
  type SalesAnalytics,
  type StockHistoryDayResponse,
  type StockHistorySeriesResponse,
  type StockRow,
} from '@/api';
import { useAppearanceHeaderActions } from '@/features/appearance';
import { useNotificationBellAction } from '@/features/notifications';
import { openDrawer, Routes, useTabBarHeight } from '@/navigation';
import { designType, useAppTheme } from '@/shared/theme';
import { AppHeader, type DatePeriod, EmptyState, ErrorState, IconButton, InfoBanner, KpiTile, LoadingSkeleton, PageBanner, Screen, SectionHeader, SegmentedControl, type SegmentedOption } from '@/shared/ui';
import { formatCount, formatCurrency, formatDisplayTime, formatPercent } from '@/shared/utils';
import { mapErrorToMessage } from '@/shared/helpers';
import { useNetworkStatus } from '@/shared/hooks';
import { getCachedResponse, setCachedResponse } from '@/shared/offline';
import { useAuthStore } from '@/state';
import {
  BestSellersCard,
  ExpenseRingCard,
  GraphSettingsSheet,
  LowStockCard,
  MonthCalendarCard,
  OrdersCard,
  PaymentSquaresCard,
  SalesAndExpensesCard,
  SalesGraphCard,
  StockDetailTable,
  StockFlowChart,
  StockGrid,
  StockHistoryList,
  type BestSellersMetric,
  type CardState,
} from '../../components';
import { sharePct } from '../../calculations';
import {
  addDays,
  beforeSoFar,
  changeText,
  dayLabel,
  expenseGroups,
  historyStart,
  hourPoints,
  hourTotals,
  monthPoints,
  PERIOD_LABEL,
  salesUntil,
  spanStart,
  weekPoints,
  withSpan,
  type ExpenseLine,
} from '../../graphModel';
import { useGraphSettingsStore } from '../../store/graphSettingsStore';
import { styles } from './styles';

// The same three periods the old DateFilter offered — `reports/summary?period=` has no others.
const PERIOD_OPTIONS: SegmentedOption<DatePeriod>[] = [
  { value: 'daily', label: 'Today' },
  { value: 'weekly', label: 'Week' },
  { value: 'monthly', label: 'Month' },
];
const TOP_SELLERS_OPTIONS: SegmentedOption<BestSellersMetric>[] = [
  { value: 'sales', label: 'Sales' },
  { value: 'qty', label: 'Qty' },
];
// The website's words (`utils/constants.ts`).
const PAYMENT_LABEL: Record<string, string> = { cash: 'Cash', easypaisa: 'Easypaisa', foodpanda: 'Foodpanda', bank_account: 'Bank Account', card: 'Card', online: 'Online' };
const paymentLabel = (method: string) => PAYMENT_LABEL[method] ?? method;
const money = (n: number) => formatCurrency(n, 'dashboard.graph');

/** "x% of sales", or a plain caption when there are no sales to compare against. */
function shareOfSales(part: number, sales: number, fallback: string): string {
  const pct = sharePct(part, sales);
  return pct === null ? fallback : `${formatPercent(pct, 'shareOfSales')} of sales`;
}

interface DashboardCachePayload {
  summary: ReportSummary;
  /** The chosen period: payments and best sellers. */
  analytics: SalesAnalytics;
  /** Every day since the 1st of last month. */
  history: SalesAnalytics;
  stockDay: StockHistoryDayResponse;
  stockHistory: StockHistorySeriesResponse;
  /** The rest have cards of their own that can wait or fail alone. */
  expenses?: ExpenseLine[];
  stock?: StockRow[];
  orders?: DayOrder[];
  otherOrders?: DayOrder[];
}

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export function HomeDashboardScreen() {
  const theme = useAppTheme();
  const tabBarHeight = useTabBarHeight();
  const appearanceActions = useAppearanceHeaderActions();
  const bellAction = useNotificationBellAction();
  const branchName = useAuthStore((state) => state.user?.branchName ?? undefined);
  const displayName = useAuthStore((state) => state.user?.displayName ?? undefined);
  const branchId = useAuthStore((state) => state.user?.branchId ?? 'unassigned');
  // The period and the graph's "Show" setting are one choice, so the graphs and
  // the figures always speak of the same days.
  const settings = useGraphSettingsStore((state) => state.settings);
  const setSettings = useGraphSettingsStore((state) => state.setSettings);
  const { span: period, compare } = settings;
  const sheet = useRef<BottomSheetModal>(null);
  const [now, setNow] = useState(() => Date.now());
  const [exporting, setExporting] = useState(false);
  const [topMetric, setTopMetric] = useState<BestSellersMetric>('sales');
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { isOffline } = useNetworkStatus();

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const today = getBusinessDate(new Date(now));
  const from = spanStart(period, today);
  const byHour = period === 'daily';
  const otherDay = compare === 'before' ? addDays(today, -1) : compare === 'lastWeek' ? addDays(today, -7) : null;

  const summary = useReportSummary(period);
  const analytics = useSalesAnalytics(from, today);
  const history = useSalesAnalytics(historyStart(today), today);
  const stockDay = useStockHistoryDay(today);
  const stockHistory = useStockHistorySeries(7);
  const expenses = useExpensesByDay(historyStart(today));
  const stock = useStock();
  const orders = useDayOrders(byHour ? today : null);
  const otherOrders = useDayOrders(byHour ? otherDay : null);

  const isLoading = summary.isLoading || analytics.isLoading || history.isLoading || stockDay.isLoading || stockHistory.isLoading;
  const firstError = summary.error ?? analytics.error ?? history.error ?? stockDay.error ?? stockHistory.error;

  const refreshing = [summary, analytics, history, stockDay, stockHistory, expenses, stock, orders, otherOrders].some((q) => q.isRefetching);
  const refetchGraph = () => {
    if (byHour) void orders.refetch();
    if (byHour && otherDay) void otherOrders.refetch();
  };
  const onRefresh = () => {
    setNow(Date.now());
    [summary, analytics, history, stockDay, stockHistory, expenses, stock].forEach((q) => void q.refetch());
    refetchGraph();
  };

  // "Branch" (not role) per the shared offline/db.ts comment: one SQLite "last
  // successful response" row per branch+period+date, overwritten on every
  // successful fetch, read back only while offline.
  //
  // `v2`: payloads cached by builds that typed `/sales-analytics` under the
  // wrong field names (`revenue`/`orders`, `totalRevenue`/`totalQty`) are a
  // different shape — read back offline, every one of those fields is
  // `undefined` ("Rs. NaN", "undefined orders"). Bumping the key means an
  // old-shape row is simply never read; it is overwritten/ignored, not parsed.
  // `v3`: the graphs of 2026-12-27 read `history`, which v2 rows do not have.
  const cacheKey = `dashboard:v3:${branchId}:${period}:${today}`;
  const [cached, setCached] = useState<{ data: DashboardCachePayload; updatedAt: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void getCachedResponse<DashboardCachePayload>(cacheKey).then((result) => {
      if (!cancelled) setCached(result);
    });
    return () => {
      cancelled = true;
    };
  }, [cacheKey]);

  const liveData: DashboardCachePayload | null = useMemo(
    () =>
      summary.data && analytics.data && history.data && stockDay.data && stockHistory.data
        ? {
            summary: summary.data,
            analytics: analytics.data,
            history: history.data,
            stockDay: stockDay.data,
            stockHistory: stockHistory.data,
            expenses: expenses.data,
            stock: stock.data?.rows,
            orders: orders.data,
            otherOrders: otherOrders.data,
          }
        : null,
    [summary.data, analytics.data, history.data, stockDay.data, stockHistory.data, expenses.data, stock.data, orders.data, otherOrders.data],
  );

  useEffect(() => {
    if (liveData) void setCachedResponse(cacheKey, liveData);
  }, [cacheKey, liveData]);

  const showingCache = !liveData && isOffline && !!cached;
  const data = liveData ?? (showingCache ? cached!.data : null);

  const handleExport = async () => {
    setExporting(true);
    try {
      const csv = await getSalesAnalyticsExportCsv(from, today);
      await Share.share({ title: `Branch sales ${from} to ${today}`, message: csv });
    } catch (error) {
      Alert.alert('Export failed', mapErrorToMessage(error));
    } finally {
      setExporting(false);
    }
  };

  // ── The graph ──
  const comparing = compare !== 'none';
  const days = data?.history.daily ?? [];
  const otherName = byHour ? (compare === 'lastWeek' && otherDay ? `last ${dayLabel(otherDay).slice(0, 3)}` : 'yesterday') : period === 'weekly' ? 'last week' : 'last month';
  const points = !byHour
    ? (period === 'weekly' ? weekPoints : monthPoints)(days, today, comparing)
    : data?.orders
      ? hourPoints(hourTotals(data.orders), otherDay && data.otherOrders ? hourTotals(data.otherOrders) : null, now)
      : [];
  // A cached answer has no request running behind it: what is not in it stays missing.
  const stateOf = (value: unknown, failed: boolean): CardState => (value !== undefined ? 'ready' : failed || showingCache ? 'failed' : 'loading');
  const graphState: CardState = !byHour
    ? 'ready'
    : stateOf(data?.orders, orders.isError) !== 'ready' || !otherDay
      ? stateOf(data?.orders, orders.isError)
      : stateOf(data?.otherOrders, otherOrders.isError);
  // A day half gone is measured against the same half of the other day.
  const otherSoFar = byHour ? salesUntil(data?.otherOrders ?? [], now - (compare === 'lastWeek' ? 7 : 1) * 86_400_000) : beforeSoFar(points);
  const change =
    comparing && data && graphState === 'ready' ? changeText(data.summary.totalRevenue, otherSoFar, byHour ? `${otherName} by this time` : `the same days of ${otherName}`) : null;
  // Only against a real figure: no ring when the other days sold nothing.
  const ring = change && data && otherSoFar > 0 ? { pct: (data.summary.totalRevenue / otherSoFar) * 100, label: otherName } : null;

  return (
    <Screen>
      {/* The redesign's topbar (logo · "Mountain Bakes" · bell · avatar) is the shared AppHeader's job — kept as is here. */}
      <AppHeader
        title={greeting()}
        subtitle={branchName ?? 'No branch assigned'}
        actions={[...appearanceActions, bellAction, { icon: 'menu', onPress: openDrawer, accessibilityLabel: 'Open menu' }]}
      />
      {showingCache ? (
        <InfoBanner kind="warn" icon="clock" style={styles.offline}>
          {`Last updated ${formatDisplayTime(new Date(cached!.updatedAt).toISOString())} · Offline`}
        </InfoBanner>
      ) : null}
      <ScrollView
        contentContainerStyle={[styles.body, { paddingBottom: theme.spacing.lg + tabBarHeight }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />}>
        <PageBanner
          greet={displayName}
          note={
            data
              ? `${PERIOD_LABEL[period]}: ${data.summary.totalPending} ${data.summary.totalPending === 1 ? 'order' : 'orders'} waiting`
              : undefined
          }
          actions={[
            // `initial: false` keeps the Sales list under the form, so Back lands there.
            { label: 'New sale', icon: 'plus', main: true, onPress: () => navigation.navigate(Routes.SALES_TAB, { screen: Routes.NEW_SALE, initial: false }) },
            { label: 'New order', icon: 'orders', onPress: () => navigation.navigate(Routes.ORDERS_TAB) },
          ]}
        />

        <View style={styles.periodRow}>
          <SegmentedControl options={PERIOD_OPTIONS} value={period} onChange={(next) => setSettings(withSpan(settings, next))} style={styles.periodSeg} />
          <IconButton icon="refresh" accessibilityLabel="Refresh dashboard" onPress={onRefresh} loading={refreshing} />
        </View>

        {isLoading && !data ? (
          <View style={styles.stack}>
            <LoadingSkeleton height={170} />
            <LoadingSkeleton height={110} />
            <LoadingSkeleton height={190} />
          </View>
        ) : firstError && !data ? (
          <ErrorState message={mapErrorToMessage(firstError)} onRetry={onRefresh} />
        ) : data ? (
          <>
            {/* ── Sales, with Net / Orders / Avg order and the graph ── */}
            <SalesGraphCard
              title={byHour ? 'Sales today' : `Sales ${PERIOD_LABEL[period].toLowerCase()}`}
              total={formatCurrency(data.summary.totalRevenue, 'summary.totalRevenue')}
              change={change}
              ring={ring}
              stats={[
                { id: 'net', label: 'Net (sales − expenses)', value: formatCurrency(data.summary.totalProfit, 'summary.totalProfit') },
                { id: 'orders', label: 'Orders', value: formatCount(data.summary.totalOrders, 'summary.totalOrders') },
                { id: 'avg', label: 'Avg order', value: formatCurrency(data.summary.averageOrderValue, 'summary.averageOrderValue') },
              ]}
              points={points}
              names={{
                value: PERIOD_LABEL[period],
                top: byHour ? 'Busiest hour' : 'Best day',
                before: comparing ? otherName.charAt(0).toUpperCase() + otherName.slice(1) : null,
              }}
              settings={settings}
              onKindChange={(kind) => setSettings({ ...settings, kind })}
              onOpenSettings={() => sheet.current?.present()}
              onExport={handleExport}
              exporting={exporting}
              money={money}
              state={graphState}
              onRetry={refetchGraph}
            />

            {/* ── Expenses / Discounts / Returns ── */}
            <View style={styles.grid3}>
              <KpiTile
                index={0}
                label="Expenses"
                value={formatCurrency(data.summary.totalExpenses, 'summary.totalExpenses')}
                sub={shareOfSales(data.summary.totalExpenses, data.summary.totalRevenue, 'logged')}
                dot={theme.colors.danger}
              />
              <KpiTile
                index={1}
                label="Discounts"
                value={formatCurrency(data.summary.totalDiscount, 'summary.totalDiscount')}
                sub={shareOfSales(data.summary.totalDiscount, data.summary.totalRevenue, 'applied')}
                dot={theme.colors.secondary}
              />
              <KpiTile
                index={2}
                label="Returns"
                value={formatCount(data.stockDay.row.returnedQty, 'stockDay.returnedQty')}
                sub={period === 'daily' ? 'units' : 'units today'}
                dot={theme.colors.violet}
              />
            </View>

            <SectionHeader title="Sales" linkLabel="Reports" onLinkPress={() => navigation.navigate(Routes.REPORTS_STACK)} />
            <MonthCalendarCard days={days} today={today} money={money} />
            <SalesAndExpensesCard
              days={days}
              expenses={data.expenses ?? []}
              today={today}
              money={money}
              state={stateOf(data.expenses, expenses.isError)}
              onRetry={() => void expenses.refetch()}
            />
            <PaymentSquaresCard methods={data.analytics.paymentMethods} label={paymentLabel} note={PERIOD_LABEL[period]} money={money} />
            <ExpenseRingCard
              groups={expenseGroups(data.expenses ?? [], from)}
              sales={data.analytics.totalSales}
              note={PERIOD_LABEL[period]}
              money={money}
              state={stateOf(data.expenses, expenses.isError)}
              onRetry={() => void expenses.refetch()}
            />
            <BestSellersCard
              products={data.analytics.topProducts}
              metric={topMetric}
              note={PERIOD_LABEL[period]}
              money={money}
              right={<SegmentedControl options={TOP_SELLERS_OPTIONS} value={topMetric} onChange={setTopMetric} style={styles.smallSeg} />}
            />
            <LowStockCard rows={data.stock ?? []} state={stateOf(data.stock, stock.isError)} onRetry={() => void stock.refetch()} onOpen={() => navigation.navigate(Routes.STOCK_TAB)} />

            {/* ── Branch stock ── */}
            <SectionHeader title="Branch stock" linkLabel="Open stock" onLinkPress={() => navigation.navigate(Routes.STOCK_TAB)} />
            <StockGrid row={data.stockDay.row} difference={data.stockDay.reconciliation.difference} />
            <Text style={[designType.sm, styles.center, { color: theme.colors.textSecondary }]}>
              Valued at current prices ·{' '}
              {data.stockDay.reconciliation.difference === 0
                ? 'agrees with the Stock page'
                : `${formatCount(data.stockDay.reconciliation.difference, 'reconciliation.difference')} difference vs the Stock page`}
            </Text>

            {/* ── Below the mockup: the app's further sections, restyled to match ── */}
            <SectionHeader title="Orders" style={styles.gapTop} />
            <OrdersCard total={data.summary.totalOrders} pending={data.summary.totalPending} cancelled={data.summary.totalCancelled} />

            <SectionHeader title="Stock detail" style={styles.gapTop} />
            <StockFlowChart row={data.stockDay.row} />
            <StockDetailTable
              row={data.stockDay.row}
              date={today}
              agrees={data.stockDay.reconciliation.difference === 0}
              unexplained={data.stockDay.reconciliation.unexplained}
            />

            <SectionHeader title="Stock history · 7 days" style={styles.gapTop} />
            <Text style={[designType.sm, styles.subline, { color: theme.colors.textSecondary }]}>Sold is valued at current prices, not the till total.</Text>
            {data.stockHistory.rows.length > 0 ? (
              // Newest first (today at the top), regardless of what order the server returns —
              // sorted explicitly by date rather than assuming/flipping a particular server order.
              <StockHistoryList rows={[...data.stockHistory.rows].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))} />
            ) : (
              <EmptyState title="No Stock History" message="Stock movements for the last 7 days will appear here." />
            )}
          </>
        ) : null}
      </ScrollView>
      <GraphSettingsSheet ref={sheet} value={settings} onApply={setSettings} onRequestClose={() => sheet.current?.dismiss()} />
    </Screen>
  );
}
