import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useStoreSupplierHistory, useStoreSuppliers, type StoreSupplier, type StoreSupplierHistory } from '@/api';
import { Row } from '@/features/purchasing';
import { Routes, type StoreStackParamList } from '@/navigation';
import { mapErrorToMessage } from '@/shared/helpers';
import { designType, useAppTheme } from '@/shared/theme';
import { BackBar, EmptyState, ErrorState, LoadingSkeleton, Pill, PrimaryButton, Screen, SecondaryButton } from '@/shared/ui';
import { formatCurrency } from '@/shared/utils';
import { SupplierFormModal } from '../components/SupplierFormModal';
import { StoreBars, StoreCard, StoreHero, StoreRow, pageStyle } from '../components/StoreParts';
import { cheaperElsewhere, day, num, plural, priceChange, qty, titleCase } from '../utils/storeModel';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** One supplier: details, prices and how they moved, what was bought each month, and the last deliveries. */
export function StoreSupplierDetailScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<StoreStackParamList>>();
  const { supplierId } = useRoute<RouteProp<StoreStackParamList, typeof Routes.STORE_SUPPLIER_DETAIL>>().params;
  const listQ = useStoreSuppliers(true);
  const historyQ = useStoreSupplierHistory(supplierId);
  const [editing, setEditing] = useState(false);
  const s = listQ.data?.find((x) => x.id === supplierId);
  const h = historyQ.data;
  const refresh = () => { void listQ.refetch(); void historyQ.refetch(); };

  return (
    <Screen>
      <BackBar title="Supplier" onBack={navigation.goBack} />
      <ScrollView contentContainerStyle={pageStyle} refreshControl={<RefreshControl refreshing={listQ.isRefetching || historyQ.isRefetching} onRefresh={refresh} />}>
        {!s ? (
          listQ.isError ? <ErrorState message={mapErrorToMessage(listQ.error)} onRetry={refresh} />
            : listQ.isLoading || listQ.isFetching ? <LoadingSkeleton height={220} />
              : <EmptyState icon="handshake" title="This supplier was not found" />
        ) : (
          <>
            <Details s={s} averageDays={h?.averageDays ?? null} />
            {s.isActive ? <PrimaryButton label="New order" onPress={() => navigation.navigate(Routes.STORE_NEW_ORDER, { supplierId: s.id })} /> : null}
            <SecondaryButton label="Change details" onPress={() => setEditing(true)} />
            {historyQ.isError ? <ErrorState message={mapErrorToMessage(historyQ.error)} onRetry={refresh} />
              : !h ? <LoadingSkeleton height={220} />
                : h.receipts.length === 0 ? <StoreCard note={`Nothing has been received from ${s.name} yet. Prices and deliveries show here after the first one.`}>{null}</StoreCard>
                  : <History h={h} />}
          </>
        )}
      </ScrollView>
      {editing && s ? <SupplierFormModal supplier={s} onClose={() => setEditing(false)} onSaved={() => setEditing(false)} /> : null}
    </Screen>
  );
}

function Details({ s, averageDays }: { s: StoreSupplier; averageDays: number | null }) {
  const facts: Array<[string, string | null]> = [
    ['What they sell', s.category], ['Address', s.address], ['WhatsApp', s.phone ? s.whatsappNumber : null], ['Email', s.email], ['Payment', s.paymentTerms],
    ['Delivers in', s.leadTimeDays === null ? null : plural(s.leadTimeDays, 'day')],
    ['Orders arrive after', averageDays === null ? null : `${num(averageDays)} ${averageDays === 1 ? 'day' : 'days'} on average`],
    ['NTN', s.ntn], ['STRN', s.strn], ['Notes', s.notes],
  ];
  const known = facts.filter((f): f is [string, string] => !!f[1]);
  const phone = s.phone ?? s.whatsappNumber;
  return (
    <>
      <StoreHero
        title={s.name}
        lines={[[s.supplierCode, s.contactPerson].filter(Boolean).join(', '), phone ? '' : 'No phone number saved']}
        phone={phone}
        figure={formatCurrency(s.totalAmount ?? 0)}
        figureLabel="bought in all"
        badge={s.isActive ? undefined : <Pill label="Inactive" />}
      />
      {known.length ? <StoreCard>{known.map(([k, v]) => <Row key={k} label={k} value={v} />)}</StoreCard> : null}
    </>
  );
}

function History({ h }: { h: StoreSupplierHistory }) {
  const theme = useAppTheme();
  const [open, setOpen] = useState<string | null>(null);
  const shown = h.items.find((i) => i.itemId === open) ?? [...h.items].sort((a, b) => b.history.length - a.history.length)[0];
  return (
    <>
      <StoreCard title="Prices" note="Press an item to see its last six prices.">
        {h.items.map((i, n) => {
          const pct = priceChange(i);
          const other = cheaperElsewhere(i);
          return (
            <Pressable key={i.itemId} accessibilityRole="button" accessibilityState={{ selected: i === shown }} onPress={() => setOpen(i.itemId)}>
              <StoreRow first={n === 0} title={titleCase(i.itemName)} sub={`${i.packageName} of ${qty(i.packageQty, i.baseUnit)}, ${day(i.lastDay)}`} value={formatCurrency(i.price)}>
                <Text style={[designType.sm, styles.strong, { color: !pct ? theme.colors.textSecondary : pct > 0 ? theme.colors.danger : theme.colors.success }]}>
                  {pct ? `${num(Math.abs(pct))}% ${pct > 0 ? 'higher' : 'lower'} than before` : pct === 0 ? 'Same as before' : 'First price'}
                </Text>
                {other !== null ? <Text style={[designType.sm, styles.strong, { color: theme.colors.warning }]}>{i.otherSupplier} was cheaper: {formatCurrency(other)}</Text> : null}
              </StoreRow>
            </Pressable>
          );
        })}
        {shown ? (
          <View style={[styles.chart, { borderTopColor: theme.colors.border }]}>
            <Text style={[designType.h3s, { color: theme.colors.text }]}>{titleCase(shown.itemName)} over time</Text>
            <Text style={[designType.sm, { color: theme.colors.textSecondary }]}>Rupees for {shown.packageName} of {qty(shown.packageQty, shown.baseUnit)}</Text>
            {/* The same package size throughout, so a smaller bag does not look like a cheaper price. */}
            <StoreBars rows={shown.history.map((x, i) => ({ key: `${x.day}-${i}`, label: day(x.day).slice(0, 6), value: (x.price / x.packageQty) * shown.packageQty }))} />
          </View>
        ) : null}
      </StoreCard>
      <StoreCard title="Bought each month" note="Rupees, last 6 months">
        <StoreBars rows={h.months.map((m) => ({ key: m.month, label: MONTHS[Number(m.month.slice(5, 7)) - 1] ?? m.month, value: m.amount }))} />
      </StoreCard>
      <StoreCard title="Last deliveries">
        {h.receipts.map((r, n) => <StoreRow key={r.id} first={n === 0} title={day(r.receiptDate)} sub={`${r.receiptNo}, ${titleCase(r.items ?? '')}`} value={formatCurrency(r.totalAmount)} />)}
      </StoreCard>
    </>
  );
}

const styles = StyleSheet.create({
  strong: { fontWeight: '600' },
  chart: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 14, marginTop: 4 },
});
