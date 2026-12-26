import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { STORE_PO_STATUS_LABELS, useStorePurchaseOrders } from '@/api';
import { Routes, type StoreStackParamList } from '@/navigation';
import { mapErrorToMessage } from '@/shared/helpers';
import { designType, useAppTheme } from '@/shared/theme';
import { AppHeader, Card, EmptyState, ErrorState, FilterChipRow, LoadingSkeleton, PageBanner, Pill, Screen, SecondaryButton } from '@/shared/ui';
import { pageStyle, useStoreHeaderActions, useStoreSession } from '../components/StoreParts';
import { ORDER_TABS, STATUS_KIND, day, isLate, orderTotal, plural, type OrderTab } from '../utils/storeModel';

const PAGE = 30;

/** What was ordered from each supplier and what came. An order never moves stock; receiving against it does. */
export function StoreOrdersScreen() {
  const theme = useAppTheme();
  const navigation = useNavigation<NativeStackNavigationProp<StoreStackParamList>>();
  const actions = useStoreHeaderActions();
  const { today } = useStoreSession();
  const [tab, setTab] = useState<OrderTab>('open');
  const [limit, setLimit] = useState(PAGE);
  const q = useStorePurchaseOrders({ status: ORDER_TABS.find((t) => t.value === tab)!.statuses, limit });

  const counts = q.data?.counts;
  const options = ORDER_TABS.map((t) => ({ value: t.value, label: t.label, count: counts ? t.statuses.reduce((a, s) => a + (counts[s] ?? 0), 0) : undefined }));
  const open = options[0]?.count ?? 0;
  const waiting = counts?.pending_approval ?? 0;
  // While the next tab loads, `q.data` is still the last tab's.
  const rows = q.isPlaceholderData ? [] : q.data?.rows ?? [];
  const left = q.isPlaceholderData ? 0 : (q.data?.total ?? 0) - rows.length;

  return (
    <Screen>
      <AppHeader
        title="Purchase Orders"
        subtitle={!counts ? 'What was ordered and what came' : open ? `${plural(open, 'order')} open${waiting ? `, ${waiting} waiting for Admin` : ''}` : 'No order is open'}
        actions={actions}
      />
      <FlatList
        data={rows}
        keyExtractor={(o) => o.id}
        contentContainerStyle={pageStyle}
        refreshing={q.isRefetching && !q.isPlaceholderData}
        onRefresh={() => void q.refetch()}
        ListHeaderComponent={
          <View style={styles.head}>
            <PageBanner
              title={counts ? `${plural(open, 'order')} open` : 'Orders to suppliers'}
              note="What was ordered and what came"
              actions={[{ label: 'New order', icon: 'plus', main: true, onPress: () => navigation.navigate(Routes.STORE_NEW_ORDER) }]}
            />
            <FilterChipRow options={options} value={tab} onChange={(t) => { setTab(t); setLimit(PAGE); }} />
          </View>
        }
        ListEmptyComponent={
          q.isError ? <ErrorState message={mapErrorToMessage(q.error)} onRetry={() => void q.refetch()} />
            : !q.data || q.isPlaceholderData ? <LoadingSkeleton height={220} />
              : <EmptyState icon="file-list" title={tab === 'open' ? 'No order is open' : 'Nothing here'} message={tab === 'open' ? 'Press New order to write one.' : undefined} />
        }
        ListFooterComponent={left > 0 ? <SecondaryButton label={`Load more (${left} left)`} loading={q.isFetching} onPress={() => setLimit((n) => n + PAGE)} /> : undefined}
        renderItem={({ item: o }) => (
          <Pressable accessibilityRole="button" onPress={() => navigation.navigate(Routes.STORE_ORDER_DETAIL, { orderId: o.id })}>
            <Card style={styles.card}>
              <View style={styles.line}>
                <Text style={[designType.h3, styles.name, { color: theme.colors.text }]} numberOfLines={2}>{o.supplierName}</Text>
                <Text style={[designType.amt, { color: theme.colors.text }]}>{orderTotal(o)}</Text>
              </View>
              <View style={styles.line}>
                <Text style={[designType.sm, styles.name, { color: theme.colors.textSecondary }]}>{o.poNo}, {day(o.orderDate)}</Text>
                <Pill label={STORE_PO_STATUS_LABELS[o.status]} kind={STATUS_KIND[o.status]} />
              </View>
              {isLate(o, today) ? <Text style={[designType.sm, styles.late, { color: theme.colors.danger }]}>Late, expected {day(o.expectedDate)}</Text> : null}
            </Card>
          </Pressable>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: 14 },
  card: { gap: 6 },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  name: { flex: 1, minWidth: 0 },
  late: { fontWeight: '700' },
});
