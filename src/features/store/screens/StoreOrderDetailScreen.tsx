import { useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { STORE_PO_STATUS_LABELS, useActOnStorePurchaseOrder, useStorePurchaseOrder, type StorePoAction, type StorePoLine, type StorePurchaseOrder } from '@/api';
import { Notice, ReasonModal, useSubmission } from '@/features/purchasing';
import { Routes, type StoreStackParamList } from '@/navigation';
import { mapErrorToMessage } from '@/shared/helpers';
import { designType, useAppTheme } from '@/shared/theme';
import { BackBar, ErrorState, LoadingSkeleton, Pill, PrimaryButton, Screen, SecondaryButton } from '@/shared/ui';
import { formatCurrency } from '@/shared/utils';
import { StoreCard, StoreHero, StoreRow, pageStyle, useStoreSession } from '../components/StoreParts';
import { STATUS_KIND, arrivedPercent, day, isLate, isOpen, isWaiting, missingOf, orderTotal, packs, qty, statusText, titleCase } from '../utils/storeModel';

/** The two steps that end an order need a reason. */
const REASON = {
  cancel: { title: 'Cancel', text: 'The order stays in the list as cancelled. Stock does not change.', button: 'Cancel the order' },
  short_close: { title: 'Close', text: 'What has not come will no longer count as on the way. What came stays in stock.', button: 'Close the order' },
} as const;

export function StoreOrderDetailScreen() {
  const theme = useAppTheme();
  const navigation = useNavigation<NativeStackNavigationProp<StoreStackParamList>>();
  const { orderId, saved } = useRoute<RouteProp<StoreStackParamList, typeof Routes.STORE_ORDER_DETAIL>>().params;
  const { today, isApprover } = useStoreSession();
  const q = useStorePurchaseOrder(orderId);
  const act = useActOnStorePurchaseOrder();
  const submission = useSubmission('store_order_action');
  const [asking, setAsking] = useState<keyof typeof REASON | null>(null);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(saved ? { tone: 'success', text: saved } : null);
  const o = q.data;

  const run = async (action: StorePoAction, reason: string | null = null) => {
    setMessage(null);
    const result = await submission.run({ orderId, action, reason }, () => act.mutateAsync({ id: orderId, action, reason }));
    if (result.kind === 'busy') return;
    setMessage(result.kind === 'done' ? { tone: 'success', text: `${result.value.poNo}: ${statusText(result.value.status)}.` } : { tone: 'danger', text: result.message });
    if (result.kind === 'done') setAsking(null);
  };
  const approve = (poNo: string) =>
    Alert.alert(`Approve ${poNo}?`, 'The Store can send it to the supplier. Stock goes up when the delivery is received.', [
      { text: 'Go back', style: 'cancel' },
      { text: 'Approve', onPress: () => void run('approve') },
    ]);

  return (
    <Screen>
      <BackBar title={o?.poNo ?? 'Purchase order'} onBack={navigation.goBack} />
      <ScrollView contentContainerStyle={pageStyle} refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} />}>
        {message && !asking ? <Notice tone={message.tone} icon={message.tone === 'success' ? 'check' : 'warning'} text={message.text} /> : null}
        {!o ? (
          q.isError ? <ErrorState message={mapErrorToMessage(q.error)} onRetry={() => void q.refetch()} /> : <LoadingSkeleton height={260} />
        ) : (
          <>
            <StoreHero
              title={o.supplierName}
              lines={[`Ordered ${day(o.orderDate)}${o.reorderNo ? `, from ${o.reorderNo}` : ''}`]}
              phone={o.supplierPhone ?? o.supplierWhatsapp}
              figure={orderTotal(o)}
              badge={<Pill label={STORE_PO_STATUS_LABELS[o.status]} kind={STATUS_KIND[o.status]} />}
            />
            {o.expectedDate && isOpen(o) ? (
              <Notice
                tone={isLate(o, today) ? 'danger' : 'warning'}
                icon={isLate(o, today) ? 'warning' : 'calendar'}
                text={isLate(o, today) ? `This is late. It was expected ${day(o.expectedDate)}.` : `Expected ${o.expectedDate === today ? 'today' : day(o.expectedDate)}.`}
              />
            ) : null}
            {o.cancelReason || o.shortCloseReason ? <Notice text={`${o.cancelReason ? 'Cancelled' : 'Closed'}: ${o.cancelReason ?? o.shortCloseReason}`} /> : null}

            {isWaiting(o) && isApprover ? <PrimaryButton label="Approve" loading={submission.pending} onPress={() => approve(o.poNo)} /> : null}
            {isOpen(o) ? <PrimaryButton label="Receive delivery" disabled={submission.pending} onPress={() => navigation.navigate(Routes.STORE_RECEIVE_ORDER, { orderId: o.id })} /> : null}
            {o.status === 'approved' ? <SecondaryButton label="Mark as sent" loading={submission.pending} onPress={() => void run('send')} /> : null}
            {o.status === 'partially_received' ? <SecondaryButton label="The rest is not coming" disabled={submission.pending} onPress={() => setAsking('short_close')} /> : null}
            {isWaiting(o) || o.status === 'approved' || o.status === 'sent' ? <SecondaryButton label="Cancel order" disabled={submission.pending} onPress={() => setAsking('cancel')} /> : null}

            <Items o={o} />
            {o.receipts.length ? (
              <StoreCard title="Deliveries">
                {o.receipts.map((r, n) => <StoreRow key={r.id} first={n === 0} title={r.receiptNo} sub={[day(r.receiptDate), r.receivedByName].filter(Boolean).join(', ')} value={formatCurrency(r.totalAmount)} />)}
              </StoreCard>
            ) : null}
            <View style={styles.steps}>
              {([['Written by', o.createdByName, o.createdAt], ['Approved by', o.approvedByName, o.approvedAt], ['Sent by', o.sentByName, o.sentAt]] as const).map(([label, who, when]) =>
                when ? <Text key={label} style={[designType.sm, { color: theme.colors.textSecondary }]}>{label} {[who, day(when)].filter(Boolean).join(', ')}</Text> : null,
              )}
              {o.notes ? <Text style={[designType.sm, { color: theme.colors.textSecondary }]}>Note: {o.notes}</Text> : null}
            </View>
          </>
        )}
      </ScrollView>
      <ReasonModal
        visible={asking !== null}
        title={asking ? `${REASON[asking].title} ${o?.poNo ?? 'the order'}?` : ''}
        message={asking ? REASON[asking].text : undefined}
        confirmLabel={asking ? REASON[asking].button : ''}
        minLength={1}
        submitting={submission.pending}
        error={message?.tone === 'danger' ? message.text : null}
        onClose={() => { setAsking(null); setMessage(null); }}
        onSubmit={(reason) => { if (asking) void run(asking, reason); }}
      />
    </Screen>
  );
}

function Items({ o }: { o: StorePurchaseOrder }) {
  const theme = useAppTheme();
  const delivers = !isWaiting(o) && o.status !== 'cancelled';
  const share = arrivedPercent(o);
  const arrival = (l: StorePoLine) => {
    const missing = missingOf(l);
    if (missing <= 0) return <Text style={[designType.sm, styles.strong, { color: theme.colors.success }]}>{qty(l.receivedQtyBase, l.unit)} arrived</Text>;
    return (
      <Text style={[designType.sm, styles.strong, { color: theme.colors.danger }]}>
        {l.receivedQtyBase ? `${qty(l.receivedQtyBase, l.unit)} arrived, ` : ''}{qty(missing, l.unit)} {o.status === 'closed' ? 'did not come' : 'missing'}
      </Text>
    );
  };
  return (
    <StoreCard title="Items">
      {delivers ? (
        <View style={styles.meter}>
          <View style={styles.meterText}>
            <Text style={[designType.label, { color: theme.colors.text }]}>Arrived so far</Text>
            <Text style={[designType.label, { color: theme.colors.text }]}>{share}%</Text>
          </View>
          <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: share }} style={[styles.track, { backgroundColor: theme.colors.border }]}>
            <View style={[styles.fill, { width: `${share}%`, backgroundColor: theme.colors.success }]} />
          </View>
        </View>
      ) : null}
      {o.lines.map((l, n) => (
        <StoreRow
          key={l.id}
          first={n === 0}
          title={titleCase(l.itemName)}
          sub={`${packs(l.qtyPackages, l.packageName, l.packageQty, l.unit)}${l.expectedPrice ? ` at ${formatCurrency(l.expectedPrice)}` : ''}`}
          value={l.expectedPrice ? formatCurrency(l.lineTotal) : 'No price yet'}>
          {delivers ? arrival(l) : null}
        </StoreRow>
      ))}
      {o.lines.some((l) => !l.expectedPrice) ? (
        <Text style={[designType.sm, { color: theme.colors.textSecondary }]}>The total leaves out items with no price. The price is entered when the delivery is received.</Text>
      ) : null}
    </StoreCard>
  );
}

const styles = StyleSheet.create({
  strong: { fontWeight: '600' },
  steps: { gap: 3, paddingHorizontal: 4 },
  meter: { gap: 6, marginTop: 10, marginBottom: 4 },
  meterText: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5 },
});
