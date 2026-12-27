import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useStoreSuppliers } from '@/api';
import { Routes, type StoreStackParamList } from '@/navigation';
import { mapErrorToMessage } from '@/shared/helpers';
import { designType, useAppTheme } from '@/shared/theme';
import { AppHeader, Card, EmptyState, ErrorState, HeroSurface, LoadingSkeleton, PageBanner, Screen, SearchBar, SegmentedControl, useHeroInk } from '@/shared/ui';
import { formatCurrency } from '@/shared/utils';
import { SupplierFormModal } from '../components/SupplierFormModal';
import { pageStyle, useStoreHeaderActions } from '../components/StoreParts';
import { day, filterSuppliers, plural } from '../utils/storeModel';

type Show = 'active' | 'inactive';

/** Who delivers to the Store, and what was bought from them in all. Figures come from saved receipts and orders. */
export function StoreSuppliersScreen() {
  const theme = useAppTheme();
  const { ink, muted } = useHeroInk();
  const navigation = useNavigation<NativeStackNavigationProp<StoreStackParamList>>();
  const actions = useStoreHeaderActions();
  const q = useStoreSuppliers(true);
  const [show, setShow] = useState<Show>('active');
  const [find, setFind] = useState('');
  const [adding, setAdding] = useState(false);

  const all = q.data ?? [];
  const activeCount = all.filter((s) => s.isActive).length;
  const rows = filterSuppliers(all, show === 'active', find);
  const last = all.map((s) => s.lastDelivery ?? '').sort().pop();
  const figures = [
    [String(activeCount), 'Suppliers'],
    [formatCurrency(all.reduce((a, s) => a + (s.totalAmount ?? 0), 0)), 'Bought in all'],
    [String(all.reduce((a, s) => a + (s.openOrders ?? 0), 0)), 'Orders open'],
    [last ? day(last) : 'None yet', 'Last delivery'],
  ];

  return (
    <Screen>
      <AppHeader title="Suppliers" subtitle="Who delivers to the Store" actions={actions} />
      <FlatList
        data={rows}
        keyExtractor={(s) => s.id}
        contentContainerStyle={pageStyle}
        keyboardShouldPersistTaps="handled"
        refreshing={q.isRefetching}
        onRefresh={() => void q.refetch()}
        ListHeaderComponent={
          <View style={styles.head}>
            <PageBanner
              title="Who delivers to the Store"
              actions={[{ label: 'Add supplier', icon: 'plus', main: true, onPress: () => setAdding(true) }]}
            />
            {q.data ? (
              <HeroSurface style={styles.hero}>
                {figures.map(([value, label]) => (
                  <View key={label} style={styles.figure}>
                    <Text style={[designType.kpiV, { color: ink }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
                    <Text style={[designType.sm, { color: muted }]}>{label}</Text>
                  </View>
                ))}
              </HeroSurface>
            ) : null}
            <SearchBar value={find} onChangeText={setFind} placeholder="Find by name or phone" />
            <SegmentedControl<Show>
              value={show}
              onChange={setShow}
              options={[{ value: 'active', label: q.data ? `Active ${activeCount}` : 'Active' }, { value: 'inactive', label: q.data ? `Inactive ${all.length - activeCount}` : 'Inactive' }]}
            />
          </View>
        }
        ListEmptyComponent={
          q.isError ? <ErrorState message={mapErrorToMessage(q.error)} onRetry={() => void q.refetch()} />
            : !q.data ? <LoadingSkeleton height={220} />
              : <EmptyState icon="handshake" title={find.trim() ? 'No supplier matches' : show === 'active' ? 'No suppliers yet' : 'No inactive suppliers'} />
        }
        renderItem={({ item: s }) => (
          <Pressable accessibilityRole="button" onPress={() => navigation.navigate(Routes.STORE_SUPPLIER_DETAIL, { supplierId: s.id })}>
            <Card style={styles.card}>
              <View style={styles.line}>
                <Text style={[designType.h3, styles.name, { color: theme.colors.text }]} numberOfLines={2}>{s.name}</Text>
                <Text style={[designType.amt, { color: theme.colors.text }]}>{formatCurrency(s.totalAmount ?? 0)}</Text>
              </View>
              <Text style={[designType.sm, { color: theme.colors.textSecondary }]}>
                {s.deliveries ? `${s.deliveries === 1 ? '1 delivery' : `${s.deliveries} deliveries`}, last ${day(s.lastDelivery)}` : 'No delivery yet'}
              </Text>
              {s.openOrders ? <Text style={[designType.sm, styles.open, { color: theme.colors.primary }]}>{plural(s.openOrders, 'order')} open</Text> : null}
            </Card>
          </Pressable>
        )}
      />
      {adding ? (
        <SupplierFormModal
          supplier={null}
          onClose={() => setAdding(false)}
          onSaved={(s) => { setAdding(false); navigation.navigate(Routes.STORE_SUPPLIER_DETAIL, { supplierId: s.id }); }}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: 14 },
  hero: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 },
  figure: { width: '50%', paddingRight: 8 },
  card: { gap: 3 },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  name: { flex: 1, minWidth: 0 },
  open: { fontWeight: '700' },
});
