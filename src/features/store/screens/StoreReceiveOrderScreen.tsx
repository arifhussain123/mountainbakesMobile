import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useReceiveStoreOrder, useStorePurchaseOrder, type StorePurchaseOrder } from '@/api';
import { useSubmission } from '@/features/purchasing';
import { Routes, type StoreStackParamList } from '@/navigation';
import { mapErrorToMessage } from '@/shared/helpers';
import { designType, useAppTheme } from '@/shared/theme';
import { BackBar, Card, DateField, EmptyState, ErrorState, LoadingSkeleton, PrimaryButton, Screen, TextField } from '@/shared/ui';
import { formatCurrency } from '@/shared/utils';
import { pageStyle, useStoreSession } from '../components/StoreParts';
import {
  came, day, decimal, digits, isDuplicateReceipt, isOpen, newRequestId, packName, qty, receiptInput, receiveLineError, receiveLines, receiveTotal, type ReceiveLineDraft,
} from '../utils/storeModel';

/** Receive what came on an order. The items still missing are filled in; stock goes up on saving. */
export function StoreReceiveOrderScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<StoreStackParamList>>();
  const { orderId } = useRoute<RouteProp<StoreStackParamList, typeof Routes.STORE_RECEIVE_ORDER>>().params;
  const q = useStorePurchaseOrder(orderId);
  const o = q.data;
  return (
    <Screen>
      <BackBar title="Receive delivery" subtitle={o ? `${o.poNo}, ${o.supplierName}` : undefined} onBack={navigation.goBack} />
      {o && isOpen(o) ? <ReceiveForm o={o} /> : (
        <View style={pageStyle}>
          {o ? <EmptyState icon="file-list" title={`${o.poNo} is not open for delivery`} actionLabel="Go back" onAction={navigation.goBack} />
            : q.isError ? <ErrorState message={mapErrorToMessage(q.error)} onRetry={() => void q.refetch()} /> : <LoadingSkeleton height={260} />}
        </View>
      )}
    </Screen>
  );
}

function ReceiveForm({ o }: { o: StorePurchaseOrder }) {
  const theme = useAppTheme();
  const navigation = useNavigation<NativeStackNavigationProp<StoreStackParamList>>();
  const { today } = useStoreSession();
  const receive = useReceiveStoreOrder();
  const submission = useSubmission('store_receive', newRequestId);
  const [picked, setPicked] = useState('');
  const [billNo, setBillNo] = useState('');
  const [remarks, setRemarks] = useState('');
  // Filled in once: a refresh of the order must not undo what was typed.
  const [lines, setLines] = useState<ReceiveLineDraft[]>(() => receiveLines(o));
  const [batchOpen, setBatchOpen] = useState<Record<string, boolean>>({});
  const [tried, setTried] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const date = picked || today;

  const setLine = (itemId: string, patch: Partial<ReceiveLineDraft>) => setLines((all) => all.map((l) => (l.itemId === itemId ? { ...l, ...patch } : l)));

  const save = async (confirmDuplicate = false) => {
    setTried(true);
    if (!lines.some(came)) { setFailed('Enter how many came of at least one item.'); return; }
    if (lines.some((l) => receiveLineError(l, date))) { setFailed('Check the items marked in red.'); return; }
    setFailed(null);
    const input = receiptInput(o, { date, billNo, remarks }, lines, confirmDuplicate);
    const result = await submission.run(input, (requestId) => receive.mutateAsync({ input, requestId }));
    if (result.kind === 'done') {
      navigation.popTo(Routes.STORE_ORDER_DETAIL, { orderId: o.id, saved: undefined });
      Alert.alert('Delivery saved', `${result.value.receiptNo}, ${formatCurrency(result.value.totalAmount)}. The items are in stock.`);
    } else if (result.kind === 'failed') {
      if (isDuplicateReceipt(result.error) && !confirmDuplicate) {
        Alert.alert('Saved already?', result.message, [{ text: 'Go back', style: 'cancel' }, { text: 'It is another delivery', onPress: () => void save(true) }]);
      } else setFailed(result.message);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={pageStyle} keyboardShouldPersistTaps="handled">
        <Text style={[designType.p, { color: theme.colors.textSecondary }]}>The items still missing are filled in. Change what did not come.</Text>
        <Card>
          <DateField label="Received on" required value={date} onChange={setPicked} maximumDate={today} />
          <TextField label="Supplier's bill number (optional)" value={billNo} onChangeText={setBillNo} maxLength={60} />
        </Card>
        {lines.map((l) => {
          const error = tried ? receiveLineError(l, date) : null;
          return (
            <Card key={l.itemId} style={error ? { borderColor: theme.colors.danger } : null}>
              <Text style={[designType.h3, { color: theme.colors.text }]}>{l.name}</Text>
              <Text style={[designType.sm, { color: theme.colors.textSecondary }]}>{qty(l.missing, l.unit)} missing, in {packName(2, l.packageName)} of {qty(l.packageQty, l.unit)}</Text>
              <View style={styles.pair}>
                <View style={styles.flex}><TextField label={`${packName(2, l.packageName)} that came`} value={l.count} keyboardType="number-pad" onChangeText={(v) => setLine(l.itemId, { count: digits(v, 5) })} /></View>
                <View style={styles.flex}><TextField label="Price of one (Rs.)" value={l.price} keyboardType="decimal-pad" onChangeText={(v) => setLine(l.itemId, { price: decimal(v, l.price, 2) })} /></View>
              </View>
              <Text style={[designType.label, styles.sum, { color: came(l) ? theme.colors.text : theme.colors.textSecondary }]}>
                {came(l) ? `${qty(Number(l.count) * l.packageQty, l.unit)}, ${formatCurrency(Number(l.count) * Number(l.price || 0))}` : 'Did not come'}
              </Text>
              {batchOpen[l.itemId] ? (
                <>
                  <TextField label="Batch number" value={l.batch} maxLength={60} onChangeText={(v) => setLine(l.itemId, { batch: v })} />
                  <View style={styles.expiry}><DateField label="Expiry date" value={l.expiry} onChange={(v) => setLine(l.itemId, { expiry: v })} onClear={() => setLine(l.itemId, { expiry: '' })} minimumDate={date} placeholder="Not known" /></View>
                </>
              ) : (
                <Pressable accessibilityRole="button" onPress={() => setBatchOpen((x) => ({ ...x, [l.itemId]: true }))} style={styles.more}>
                  <Text style={[designType.label, { color: theme.colors.primary }]}>Batch number and expiry date (optional)</Text>
                </Pressable>
              )}
              {error ? <Text accessibilityLiveRegion="polite" style={[designType.sm, styles.error, { color: theme.colors.danger }]}>{error}</Text> : null}
            </Card>
          );
        })}
        <TextField label="Note (optional)" value={remarks} onChangeText={setRemarks} maxLength={500} multiline height={92} textAlignVertical="top" />
      </ScrollView>
      <View style={[styles.foot, { borderTopColor: theme.colors.border, backgroundColor: theme.colors.surface }]}>
        {failed ? <Text accessibilityLiveRegion="polite" style={[designType.sm, { color: theme.colors.danger }]}>{failed}</Text> : null}
        <Text style={[designType.h3, { color: theme.colors.text }]}>Total {formatCurrency(receiveTotal(lines))}<Text style={[designType.sm, { color: theme.colors.textSecondary }]}>  on {day(date)}</Text></Text>
        <PrimaryButton label="Save delivery" loading={submission.pending} onPress={() => void save()} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pair: { flexDirection: 'row', gap: 12 },
  sum: { marginTop: 12 },
  expiry: { marginTop: 16 },
  more: { minHeight: 44, justifyContent: 'center' },
  error: { marginTop: 8, fontWeight: '600' },
  foot: { borderTopWidth: 1, padding: 16, gap: 10 },
});
