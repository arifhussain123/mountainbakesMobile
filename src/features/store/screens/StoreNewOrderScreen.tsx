import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCreateStorePurchaseOrder, useStorePackages, useStorePlanItems, useStoreSuppliers } from '@/api';
import { useSubmission } from '@/features/purchasing';
import { Routes, type StoreStackParamList } from '@/navigation';
import { mapErrorToMessage } from '@/shared/helpers';
import { designType, useAppTheme } from '@/shared/theme';
import { BackBar, Card, DateField, Dropdown, ErrorState, PrimaryButton, Screen, SecondaryButton, SmallButton, TextField } from '@/shared/ui';
import { formatCurrency } from '@/shared/utils';
import { StorePicker } from '../components/StorePicker';
import { pageStyle, useStoreSession } from '../components/StoreParts';
import { blankLine, decimal, digits, draftTotal, lineFor, newRequestId, num, orderInput, orderLineError, qty, titleCase, type OrderLineDraft } from '../utils/storeModel';

/** Write an order to one supplier. Admin's own is approved on saving; the Store's waits for Admin. */
export function StoreNewOrderScreen() {
  const theme = useAppTheme();
  const navigation = useNavigation<NativeStackNavigationProp<StoreStackParamList>>();
  const params = useRoute<RouteProp<StoreStackParamList, typeof Routes.STORE_NEW_ORDER>>().params;
  const { today, isApprover } = useStoreSession();
  const suppliersQ = useStoreSuppliers();
  const itemsQ = useStorePlanItems();
  const packagesQ = useStorePackages();
  const create = useCreateStorePurchaseOrder();
  const submission = useSubmission('store_order', newRequestId);

  const [supplierId, setSupplierId] = useState(params?.supplierId ?? '');
  const [expected, setExpected] = useState('');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<OrderLineDraft[]>(() => [blankLine()]);
  const [tried, setTried] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  const items = useMemo(() => itemsQ.data ?? [], [itemsQ.data]);
  const byId = useMemo(() => new Map(items.map((p) => [p.itemId, p])), [items]);
  const itemOptions = useMemo(
    () => items.map((p) => ({ value: p.itemId, label: titleCase(p.name), note: `${qty(p.availableQty, p.baseUnit)} in store` })).sort((a, b) => a.label.localeCompare(b.label)),
    [items],
  );
  const supplierOptions = useMemo(() => (suppliersQ.data ?? []).map((s) => ({ value: s.id, label: s.name })), [suppliersQ.data]);
  const supplierName = supplierOptions.find((s) => s.value === supplierId)?.label;
  // What this supplier brought last time.
  const usual = items.filter((p) => supplierName && p.supplierName?.trim().toLowerCase() === supplierName.trim().toLowerCase() && !lines.some((l) => l.itemId === p.itemId)).slice(0, 12);

  const errorOf = (l: OrderLineDraft) => orderLineError(l, lines, byId.get(l.itemId));
  const setLine = (key: string, patch: Partial<OrderLineDraft>) => setLines((all) => all.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const loadError = suppliersQ.error ?? itemsQ.error ?? packagesQ.error;

  const save = async () => {
    setTried(true);
    if (!supplierId || lines.some(errorOf)) { setFailed('Check the fields marked in red.'); return; }
    setFailed(null);
    const input = orderInput(supplierId, expected, notes, lines);
    const result = await submission.run(input, (requestId) => create.mutateAsync({ input, requestId }));
    if (result.kind === 'failed') setFailed(result.message);
    if (result.kind !== 'done') return;
    const o = result.value;
    navigation.replace(Routes.STORE_ORDER_DETAIL, { orderId: o.id, saved: o.status === 'approved' ? `${o.poNo} saved and approved.` : `${o.poNo} sent to Admin for approval.` });
  };

  return (
    <Screen>
      <BackBar title="New purchase order" subtitle={isApprover ? 'It is approved as soon as you save it' : 'Admin approves it before it goes to the supplier'} onBack={navigation.goBack} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={pageStyle} keyboardShouldPersistTaps="handled">
          {loadError ? <ErrorState message={mapErrorToMessage(loadError)} onRetry={() => { void suppliersQ.refetch(); void itemsQ.refetch(); void packagesQ.refetch(); }} /> : null}
          <Card>
            <View style={styles.pull}>
              <StorePicker label="Supplier" placeholder="Select the supplier" options={supplierOptions} value={supplierId} onChange={setSupplierId} loading={suppliersQ.isLoading} error={tried && !supplierId ? 'Select the supplier.' : undefined} />
            </View>
            <View style={styles.gap}>
              <DateField label="Delivery expected on (optional)" value={expected} onChange={setExpected} onClear={() => setExpected('')} minimumDate={today} placeholder="Not known" />
            </View>
            {usual.length ? (
              <View style={styles.gap}>
                <Text style={[designType.label, { color: theme.colors.text }]}>Usually from {supplierName}</Text>
                <View style={styles.chips}>
                  {usual.map((p) => (
                    <SmallButton key={p.itemId} size="sm" icon="plus" label={titleCase(p.name)} accessibilityLabel={`Add ${titleCase(p.name)}`} onPress={() => setLines((all) => [...all.filter((l) => l.itemId), lineFor(p)])} />
                  ))}
                </View>
              </View>
            ) : null}
          </Card>

          {lines.map((l, i) => {
            const p = byId.get(l.itemId);
            const error = tried ? errorOf(l) : null;
            const names = packagesQ.data ?? [];
            const packages = l.packageName && !names.includes(l.packageName) ? [l.packageName, ...names] : names;
            return (
              <Card key={l.key} style={error ? { borderColor: theme.colors.danger } : null}>
                <View style={styles.pull}>
                  <StorePicker
                    label={`Item ${i + 1}`}
                    placeholder="Select the item"
                    options={itemOptions}
                    value={l.itemId}
                    loading={itemsQ.isLoading}
                    onChange={(id) => { const item = byId.get(id); if (item) setLine(l.key, lineFor(item, l.key)); }}
                  />
                </View>
                {p ? (
                  <>
                    <Text style={[designType.sm, { color: theme.colors.textSecondary, marginTop: 6 }]}>
                      {qty(p.availableQty, p.baseUnit)} in store{p.onOrderQty > 0 ? `, ${num(p.onOrderQty)} already on the way` : ''}
                    </Text>
                    <Text style={[theme.typography.label, styles.packageLabel, { color: theme.colors.textSecondary }]}>Package</Text>
                    <Dropdown options={packages.map((x) => ({ value: x, label: x }))} value={l.packageName} onChange={(v) => setLine(l.key, { packageName: v })} />
                    <View style={styles.pair}>
                      <View style={styles.flex}><TextField label={`${p.baseUnit} in one`} value={l.holds} keyboardType="decimal-pad" onChangeText={(v) => setLine(l.key, { holds: decimal(v, l.holds, 3) })} /></View>
                      <View style={styles.flex}><TextField label="How many" value={l.count} keyboardType="number-pad" onChangeText={(v) => setLine(l.key, { count: digits(v, 5) })} /></View>
                    </View>
                    <TextField label={`Price of one ${l.packageName} (Rs.)`} value={l.price} placeholder="Not known" keyboardType="decimal-pad" onChangeText={(v) => setLine(l.key, { price: decimal(v, l.price, 2) })} />
                  </>
                ) : null}
                {error ? <Text accessibilityLiveRegion="polite" style={[designType.sm, styles.error, { color: theme.colors.danger }]}>{error}</Text> : null}
                {lines.length > 1 ? (
                  <SmallButton style={styles.remove} size="sm" icon="trash" label="Remove" accessibilityLabel={`Remove item ${i + 1}`} onPress={() => setLines((all) => all.filter((x) => x.key !== l.key))} />
                ) : null}
              </Card>
            );
          })}
          <SecondaryButton label="Add another item" onPress={() => setLines((all) => [...all, blankLine()])} />
          <TextField label="Note for the supplier (optional)" value={notes} onChangeText={setNotes} maxLength={500} multiline height={92} textAlignVertical="top" />
        </ScrollView>
        <View style={[styles.foot, { borderTopColor: theme.colors.border, backgroundColor: theme.colors.surface }]}>
          {failed ? <Text accessibilityLiveRegion="polite" style={[designType.sm, { color: theme.colors.danger }]}>{failed}</Text> : null}
          <Text style={[designType.h3, { color: theme.colors.text }]}>Total {formatCurrency(draftTotal(lines))}</Text>
          <PrimaryButton label={isApprover ? 'Save order' : 'Send for approval'} loading={submission.pending} onPress={() => void save()} />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  // The picker carries a form field's top margin, which a card already has.
  pull: { marginTop: -16 },
  gap: { marginTop: 16, gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  packageLabel: { fontWeight: '700', marginTop: 16, marginBottom: 8 },
  pair: { flexDirection: 'row', gap: 12 },
  error: { marginTop: 10, fontWeight: '600' },
  remove: { alignSelf: 'flex-start', marginTop: 14 },
  foot: { borderTopWidth: 1, padding: 16, gap: 10 },
});
