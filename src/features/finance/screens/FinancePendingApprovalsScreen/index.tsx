import { useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { getBusinessDate, useDeletePendingBranchIncome, usePendingApprovals, type FinancePendingApproval } from '@/api';
import { useAuthStore } from '@/state';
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
  FormBottomSheet,
  PrimaryButton,
  TextField,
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
  // Old branch income approvals: no screen decides them, so Admin / Finance
  // Admin delete them here (a soft delete with a reason — the API checks the role).
  const role = useAuthStore((s) => s.user?.role);
  const canDelete = role === 'super_admin' || role === 'finance_admin';
  const branchIncome = useMemo(() => items.filter((i) => i.kind === 'branch_income'), [items]);
  const deleteSheetRef = useRef<BottomSheetModal>(null);
  const [deleting, setDeleting] = useState<FinancePendingApproval[]>([]);
  const askDelete = (list: FinancePendingApproval[]) => {
    setDeleting(list);
    deleteSheetRef.current?.present();
  };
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
            {canDelete && branchIncome.length > 1 ? (
              <SecondaryButton label={`Delete all ${branchIncome.length} branch income`} onPress={() => askDelete(branchIncome)} />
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
                ) : canDelete ? (
                  <SecondaryButton label="Delete" onPress={() => askDelete([item])} />
                ) : (
                  <Text style={[theme.typography.label, { color: theme.colors.textSecondary }]}>Admin can delete this</Text>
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
      <FormBottomSheet
        ref={deleteSheetRef}
        title={`Delete ${deleting.length} branch income approval${deleting.length === 1 ? '' : 's'}`}
        onRequestClose={() => deleteSheetRef.current?.dismiss()}
        onDismiss={() => setDeleting([])}>
        {deleting.length > 0 ? <DeleteForm items={deleting} onClose={() => deleteSheetRef.current?.dismiss()} /> : null}
      </FormBottomSheet>
    </Screen>
  );
}

/**
 * Soft-delete pending branch income approvals with a reason. They stop
 * counting as pending (so they no longer block a month's freeze); each is
 * stamped deleted with who and why and stays in the records.
 */
function DeleteForm({ items, onClose }: { items: FinancePendingApproval[]; onClose: () => void }) {
  const theme = useAppTheme();
  const del = useDeletePendingBranchIncome();
  const [reason, setReason] = useState('');
  const problem = reason.trim().length < 5 ? 'Give a reason of at least 5 characters.' : null;
  const total = items.reduce((s, i) => s + i.amount, 0);

  const save = () => {
    if (problem || del.isPending) return;
    del.mutate(
      { ids: items.map((i) => i.id), reason: reason.trim() },
      {
        onSuccess: (r) => {
          Alert.alert('Deleted', `${r.deleted.length} branch income approval${r.deleted.length === 1 ? '' : 's'} deleted.`);
          onClose();
        },
        onError: (e) => Alert.alert('Could Not Delete', mapErrorToMessage(e)),
      },
    );
  };

  return (
    <View style={{ gap: 10 }}>
      <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
        {items.map((i) => `${i.refNo} · ${i.description}`).join('\n')}
      </Text>
      <Text style={[theme.typography.bodySmall, { color: theme.colors.text, fontWeight: '700' }]}>Total {formatMoney2(total)}</Text>
      <Text style={[theme.typography.label, { color: theme.colors.textSecondary }]}>
        They stop counting as pending. Each is stamped deleted with your name and reason and stays in the records; no voucher is touched.
      </Text>
      <TextField
        label="Reason"
        required
        value={reason}
        onChangeText={setReason}
        multiline
        maxLength={500}
        editable={!del.isPending}
        placeholder="e.g. Old approval, superseded by cash transfers"
        error={reason !== '' && problem ? problem : undefined}
      />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <SecondaryButton label="Cancel" onPress={onClose} disabled={del.isPending} />
        </View>
        <View style={{ flex: 1.4 }}>
          <PrimaryButton label={`Delete ${items.length}`} onPress={save} loading={del.isPending} disabled={!!problem} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rangeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summary: { gap: 4 },
  summaryLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  rowTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  rowBottom: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
});
