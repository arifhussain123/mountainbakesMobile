import { useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { getBusinessDate, usePendingApprovals, type FinancePendingApproval } from '@/api';
import { navigateToRecord } from '@/navigation/helpers';
import { useTabBarHeight } from '@/navigation';
import { mapErrorToMessage } from '@/shared/helpers';
import { useAppTheme } from '@/shared/theme';
import {
  AppHeader,
  Card,
  DateRangeSheet,
  EmptyState,
  ErrorState,
  FilterChipRow,
  LoadingSkeleton,
  Screen,
  SecondaryButton,
  StatusBadge,
} from '@/shared/ui';
import { formatDisplayDate, type DateRange } from '@/shared/utils';
import { formatMoney2 } from '../../utils/financeFormat';
import { PENDING_APPROVAL_LABELS } from '@/features/admin/screens/DailyLedger/ledgerDisplay';
import { PENDING_REVIEW_TARGET } from '@/features/admin/utils/ledgerActions';

type Scope = 'all' | 'dates';
const SCOPES = [
  { value: 'all' as const, label: 'All dates' },
  { value: 'dates' as const, label: 'Choose dates' },
];

/** 'YYYY-MM-DD' → the 1st and last day of its month. */
function monthOf(date: string): DateRange {
  const [y, m] = date.split('-').map(Number) as [number, number];
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const mm = String(m).padStart(2, '0');
  return { from: `${y}-${mm}-01`, to: `${y}-${mm}-${String(last).padStart(2, '0')}` };
}

/**
 * Pending Approvals — every document waiting for a decision, any kind: Income
 * & Expense entries and drafts, partner transactions, salaries and advances
 * (and, with dates chosen, branch income approvals). The web's Pending
 * Approvals "all kinds" panel, and the same list the Monthly Ledger counts
 * before it lets a month freeze — so "10 items in September are waiting" can be
 * found by choosing September here.
 *
 * Each row's Review opens the screen that decides that kind of document.
 */
export function FinancePendingApprovalsScreen() {
  const theme = useAppTheme();
  const tabBarHeight = useTabBarHeight();
  const today = getBusinessDate();
  const [scope, setScope] = useState<Scope>('all');
  const [range, setRange] = useState<DateRange>(() => monthOf(today));
  const sheetRef = useRef<BottomSheetModal>(null);

  const q = usePendingApprovals(scope === 'dates' ? range : {});
  const items = useMemo(() => q.data ?? [], [q.data]);
  const total = useMemo(() => items.reduce((s, i) => s + i.amount, 0), [items]);

  function chooseScope(next: Scope) {
    setScope(next);
    if (next === 'dates') sheetRef.current?.present();
  }

  function review(item: FinancePendingApproval) {
    const target = PENDING_REVIEW_TARGET[item.kind];
    if (target) navigateToRecord(target.stack, target.screen ? { screen: target.screen } : {});
  }

  return (
    <Screen>
      <AppHeader title="Pending Approvals" subtitle="Everything waiting for a decision" actions={[{ icon: 'refresh', onPress: () => void q.refetch(), accessibilityLabel: 'Refresh' }]} />
      <FlatList
        data={items}
        keyExtractor={(i) => `${i.kind}:${i.id}`}
        contentContainerStyle={{ padding: theme.spacing.lg, paddingBottom: theme.spacing.lg + tabBarHeight }}
        refreshing={q.isRefetching}
        onRefresh={() => void q.refetch()}
        ListHeaderComponent={
          <View style={{ gap: theme.spacing.sm, marginBottom: theme.spacing.md }}>
            <FilterChipRow options={SCOPES} value={scope} onChange={chooseScope} />
            {scope === 'dates' ? (
              <View style={styles.rangeRow}>
                <Text style={[theme.typography.bodySmall, { color: theme.colors.text, fontWeight: '600' }]}>
                  {formatDisplayDate(range.from)} – {formatDisplayDate(range.to)}
                </Text>
                <Pressable accessibilityRole="button" hitSlop={8} onPress={() => sheetRef.current?.present()}>
                  <Text style={[theme.typography.bodySmall, { color: theme.colors.primary, fontWeight: '700' }]}>Change</Text>
                </Pressable>
              </View>
            ) : null}
            {!q.isLoading && !q.error ? (
              <Card style={styles.summary}>
                <Text style={[theme.typography.label, { color: theme.colors.textSecondary }]}>
                  {scope === 'dates' ? 'WAITING ON THESE DATES' : 'WAITING, ANY DATE'}
                </Text>
                <View style={styles.summaryLine}>
                  <Text style={[theme.typography.cardTitle, { color: theme.colors.text }]}>
                    {items.length} item{items.length === 1 ? '' : 's'}
                  </Text>
                  <Text style={[theme.typography.cardTitle, { color: theme.colors.text }]}>{formatMoney2(total)}</Text>
                </View>
              </Card>
            ) : null}
            {q.isLoading ? <LoadingSkeleton height={160} /> : null}
            {q.error ? <ErrorState message={mapErrorToMessage(q.error)} onRetry={() => void q.refetch()} /> : null}
          </View>
        }
        ListEmptyComponent={
          !q.isLoading && !q.error ? (
            <EmptyState
              title="Nothing waiting"
              message={scope === 'dates' ? 'No document dated in this range is waiting for approval.' : 'No document is waiting for approval.'}
            />
          ) : undefined
        }
        renderItem={({ item }) => {
          const target = PENDING_REVIEW_TARGET[item.kind];
          return (
            <Card style={{ marginBottom: 8 }}>
              <View style={styles.rowTop}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[theme.typography.bodySmall, { color: theme.colors.text, fontWeight: '700' }]}>
                    {PENDING_APPROVAL_LABELS[item.kind] ?? item.kind}
                  </Text>
                  <Text style={[theme.typography.label, { color: theme.colors.textSecondary, marginTop: 2 }]}>
                    {item.refNo} · {item.date ? formatDisplayDate(item.date) : '—'}
                  </Text>
                </View>
                <Text style={[theme.typography.bodySmall, { color: theme.colors.text, fontWeight: '700' }]}>{formatMoney2(item.amount)}</Text>
              </View>
              {item.description ? (
                <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary, marginTop: 6 }]} numberOfLines={3}>
                  {item.description}
                </Text>
              ) : null}
              <View style={styles.rowBottom}>
                <StatusBadge label={item.status === 'draft' ? 'Draft' : 'Awaiting approval'} variant={item.status === 'draft' ? 'neutral' : 'warning'} />
                {item.raisedBy ? (
                  <Text style={[theme.typography.label, { color: theme.colors.textSecondary, flex: 1 }]} numberOfLines={1}>
                    by {item.raisedBy}
                  </Text>
                ) : (
                  <View style={{ flex: 1 }} />
                )}
                {target ? (
                  <SecondaryButton label="Review" onPress={() => review(item)} />
                ) : (
                  <Text style={[theme.typography.label, { color: theme.colors.textSecondary }]}>Raise on the Help Desk</Text>
                )}
              </View>
            </Card>
          );
        }}
      />
      <DateRangeSheet
        ref={sheetRef}
        today={today}
        value={range}
        maxDate={today}
        onApply={(r) => {
          setRange(r);
          setScope('dates');
          sheetRef.current?.dismiss();
        }}
        onRequestClose={() => sheetRef.current?.dismiss()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  rangeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summary: { gap: 4 },
  summaryLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  rowTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  rowBottom: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
});
