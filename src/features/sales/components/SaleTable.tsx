import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native';
import { FLAT_CARD, tintFill, useAppTheme } from '@/shared/theme';
import { Card, StatusBadge } from '@/shared/ui';
import { formatCurrency, formatDisplayTime } from '@/shared/utils';
import type { Order } from '@/api';
import { PAYMENT_LABEL } from './payment';

export interface SaleTableProps {
  order: Order;
  /** Opens the sale; leave out where there is no detail screen (Production). */
  onPress?: () => void;
  /** Set by the offline sync queue — absent for a sale already on the server. */
  syncState?: 'pending' | 'failed';
  /** The sale's own screen: everything open, plus the phone number and each line's price. */
  detailed?: boolean;
}

/** Lines shown in a list before "+N more". */
const MAX_ITEMS = 4;
/** Longer comments than this get a "Show more". */
const LONG_COMMENT = 50;
/** Large system text still grows, but not past what the columns can hold. */
const MAX_FONT_SCALE = 1.3;

/**
 * Column widths. The first four (318) fit a 360pt phone's list; the rest is
 * reached by scrolling the table sideways. Wider screens share out the spare
 * room in the same proportions.
 */
const COLUMN: Record<'customer' | 'products' | 'qty' | 'amount' | 'payment' | 'comment', ViewStyle> = {
  customer: { flexGrow: 90, flexShrink: 0, flexBasis: 90 },
  products: { flexGrow: 92, flexShrink: 0, flexBasis: 92 },
  qty: { flexGrow: 56, flexShrink: 0, flexBasis: 56 },
  amount: { flexGrow: 80, flexShrink: 0, flexBasis: 80 },
  payment: { flexGrow: 82, flexShrink: 0, flexBasis: 82 },
  comment: { flexGrow: 120, flexShrink: 0, flexBasis: 120 },
};
/** Products + Quantity share one block, so a wrapped name keeps its own quantity beside it. */
const ITEMS_BLOCK: ViewStyle = { flexGrow: 148, flexShrink: 0, flexBasis: 148 };
const TABLE_WIDTH = 520;

/** One sale as a single table: a heading row and one row holding all of its information. */
export function SaleTable({ order, onPress, syncState, detailed = false }: SaleTableProps) {
  const theme = useAppTheme();
  const [expanded, setExpanded] = useState(false);
  const open = detailed || expanded;

  const line = { borderColor: theme.colors.border };
  const ink = { color: theme.colors.text };
  const faint = { color: theme.colors.textSecondary };
  const accent = { color: theme.colors.primary };

  const customer = order.customerName || 'Walking Customer';
  const time = formatDisplayTime(order.createdAt);
  const amount = order.paymentMethod === 'staff' ? 'No Charge' : formatCurrency(order.grandTotal);
  const payment = PAYMENT_LABEL[order.paymentMethod] ?? order.paymentMethod;
  const comment = order.notes?.trim() ?? '';

  const shown = open ? order.items : order.items.slice(0, MAX_ITEMS);
  const hidden = order.items.length - shown.length;
  const canExpand = !detailed && (order.items.length > MAX_ITEMS || comment.length > LONG_COMMENT);
  const toggle = (label: string) => (
    <Text accessibilityRole="button" suppressHighlighting onPress={() => setExpanded((v) => !v)} maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.small, styles.strong, accent]}>
      {label}
    </Text>
  );

  const head = (label: string, column: ViewStyle, last = false, align?: TextStyle) => (
    <View style={[styles.cell, styles.headCell, column, line, !last && styles.divider]}>
      <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.head, accent, align]}>
        {label}
      </Text>
    </View>
  );

  const label = [
    customer,
    order.orderNumber,
    time,
    order.items.map((item) => `${item.qty} ${item.productName}`).join(', '),
    amount,
    payment,
    comment || 'no comment',
  ].join(', ');

  const table: ReactNode = (
    <>
      <View style={[styles.row, styles.headRow, line, { backgroundColor: tintFill(theme) }]}>
        {head('Customer / Sale ID', COLUMN.customer)}
        <View style={[styles.row, ITEMS_BLOCK]}>
          {head('Products', COLUMN.products)}
          {head('Quantity', COLUMN.qty, false, styles.right)}
        </View>
        {head('Amount', COLUMN.amount, false, styles.right)}
        {head('Payment Method', COLUMN.payment)}
        {head('Comment', COLUMN.comment, true)}
      </View>

      <View style={styles.row}>
        <View style={[styles.cell, COLUMN.customer, styles.divider, line]}>
          <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.text, styles.strong, ink]}>{customer}</Text>
          <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.small, faint]}>{order.orderNumber}</Text>
          {time ? <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.small, faint]}>{time}</Text> : null}
          {detailed && order.customerPhone ? (
            <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.small, faint]}>{order.customerPhone}</Text>
          ) : null}
        </View>

        <View style={ITEMS_BLOCK}>
          {(shown.length ? shown : [null]).map((item, index) => {
            const last = index === Math.max(shown.length, 1) - 1;
            // The last line fills what is left, so the column dividers reach the bottom.
            const fit = [index > 0 && styles.nextItem, !last && styles.tightBottom];
            return (
              <View key={item ? `${item.productId || item.productName}-${index}` : 'none'} style={[styles.row, last && styles.fill]}>
                <View style={[styles.cell, COLUMN.products, styles.divider, line, fit]}>
                  <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.text, ink]}>{item?.productName ?? '—'}</Text>
                  {detailed && item ? (
                    <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.small, faint]}>
                      {`${item.qty} × ${formatCurrency(item.unitPrice)}${item.discount > 0 ? ` − ${formatCurrency(item.discount)} disc.` : ''} = ${formatCurrency(item.lineTotal)}`.replace(/Rs\. /g, 'Rs.\u00a0')}
                    </Text>
                  ) : null}
                  {last && hidden > 0 ? toggle(`+${hidden} more`) : null}
                  {last && canExpand && expanded && order.items.length > MAX_ITEMS ? toggle('Show less') : null}
                </View>
                <View style={[styles.cell, COLUMN.qty, styles.divider, line, fit]}>
                  <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.text, styles.right, styles.number, ink]}>{item?.qty ?? '—'}</Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={[styles.cell, COLUMN.amount, styles.divider, line]}>
          <Text maxFontSizeMultiplier={MAX_FONT_SCALE} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.text, styles.strong, styles.right, styles.number, accent]}>
            {amount}
          </Text>
        </View>
        <View style={[styles.cell, COLUMN.payment, styles.divider, line]}>
          <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.text, ink]}>{payment}</Text>
        </View>
        <View style={[styles.cell, COLUMN.comment]}>
          <Text maxFontSizeMultiplier={MAX_FONT_SCALE} numberOfLines={open ? undefined : 3} style={[styles.text, comment ? ink : faint]}>
            {comment || '—'}
          </Text>
          {canExpand && comment.length > LONG_COMMENT ? toggle(expanded ? 'Show less' : 'Show more') : null}
        </View>
      </View>
    </>
  );

  return (
    <View style={!detailed && styles.wrap}>
      {syncState ? (
        <View style={styles.sync}>
          <StatusBadge label={syncState === 'pending' ? 'Waiting to sync' : 'Sync failed · Fix'} variant={syncState === 'pending' ? 'warning' : 'danger'} />
        </View>
      ) : null}
      <Card style={[FLAT_CARD, styles.card]}>
        <ScrollView horizontal bounces={false} persistentScrollbar nestedScrollEnabled contentContainerStyle={styles.scroll}>
          {onPress ? (
            // Inside the scroll view, so a sideways drag scrolls and a tap opens the sale.
            <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint="Opens this sale" onPress={onPress} style={styles.table}>
              {table}
            </Pressable>
          ) : (
            <View style={styles.table}>{table}</View>
          )}
        </ScrollView>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 12 },
  sync: { marginBottom: 6, alignSelf: 'flex-start' },
  card: { padding: 0, borderRadius: 16, overflow: 'hidden' },
  scroll: { flexGrow: 1 },
  table: { flexGrow: 1, minWidth: TABLE_WIDTH },
  row: { flexDirection: 'row', alignItems: 'stretch' },
  fill: { flexGrow: 1 },
  headRow: { borderBottomWidth: 1 },
  headCell: { paddingVertical: 7, justifyContent: 'center' },
  cell: { paddingHorizontal: 6, paddingVertical: 10 },
  divider: { borderRightWidth: 1 },
  nextItem: { paddingTop: 3 },
  tightBottom: { paddingBottom: 3 },
  head: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
  text: { fontSize: 13, lineHeight: 17 },
  small: { fontSize: 11, lineHeight: 15 },
  strong: { fontWeight: '600' },
  right: { textAlign: 'right' },
  number: { fontVariant: ['tabular-nums'] },
});
