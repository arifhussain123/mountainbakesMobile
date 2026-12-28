import { useState } from 'react';
import { StyleSheet, Text, View, type TextStyle } from 'react-native';
import { tintFill, useAppTheme } from '@/shared/theme';
import type { ProductionOrder } from '@/api';
import { effectiveQty, fulfilledTotals, isVerified, livePackingItems, requestedTotals } from '../utils/demandLines';

/** Products shown before "+N more". */
const MAX_ITEMS = 4;
/** Large system text still grows, but not past what the columns can hold. */
const MAX_FONT_SCALE = 1.3;

/** A demand's products, laid out as the Sales list's table (see SaleTable). */
export function DemandLinesTable({ order }: { order: ProductionOrder }) {
  const theme = useAppTheme();
  const [open, setOpen] = useState(false);
  // Asked for or sent: a line cut to 0 stays, so Qty adds up to its total.
  const all = (order.items ?? []).filter((it) => Number(it.qty) > 0 || effectiveQty(it) > 0);
  const shown = open ? all : all.slice(0, MAX_ITEMS);
  const verified = isVerified(order);
  const asked = requestedTotals(order);
  const counted = fulfilledTotals(order);
  const packing = livePackingItems(order.packingItems).length;

  const line = { borderColor: theme.colors.border };
  const ink = { color: theme.colors.text };
  const accent = { color: theme.colors.primary };
  const text = (value: string, style: TextStyle | TextStyle[]) => (
    <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={style}>
      {value}
    </Text>
  );
  const figures = (qty: string, got: string, style: TextStyle[]) => (
    <>
      <View style={[styles.cell, styles.qty, styles.divider, line]}>{text(qty, [...style, styles.right])}</View>
      <View style={[styles.cell, styles.verified]}>{text(got, [...style, styles.right])}</View>
    </>
  );

  return (
    <View style={[styles.table, line]}>
      <View style={[styles.row, { backgroundColor: tintFill(theme) }]}>
        <View style={[styles.cell, styles.products, styles.divider, line]}>{text('Products', [styles.head, accent])}</View>
        {figures('Qty', 'Verified', [styles.head, accent])}
      </View>
      {shown.map((item, index) => {
        // A line Production added was never asked for: no Qty of its own.
        const want = item.addedByProduction ? 0 : Number(item.qty) || 0;
        return (
          <View key={`${item.productId || item.productName}-${index}`} style={styles.row}>
            <View style={[styles.cell, styles.products, styles.divider, line]}>{text(item.productName, [styles.text, ink])}</View>
            {figures(want ? String(want) : '—', verified ? String(effectiveQty(item)) : '—', [styles.text, ink])}
          </View>
        );
      })}
      {all.length > MAX_ITEMS ? (
        <Text
          accessibilityRole="button"
          suppressHighlighting
          onPress={() => setOpen((v) => !v)}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          style={[styles.more, accent]}>
          {open ? 'Show less' : `+${all.length - MAX_ITEMS} more`}
        </Text>
      ) : null}
      <View style={[styles.row, styles.total, line]}>
        <View style={[styles.cell, styles.products, styles.divider, line]}>
          {text('Total', [styles.text, styles.strong, ink])}
          {text(
            `${verified && counted.products !== asked.products ? `${counted.products} of ${asked.products}` : asked.products} products${packing > 0 ? ` · ${packing} packing` : ''}`,
            [styles.small, { color: theme.colors.textSecondary }],
          )}
        </View>
        {figures(asked.qty.toLocaleString('en-US'), verified ? counted.qty.toLocaleString('en-US') : '—', [styles.text, styles.strong, accent])}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  table: { borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'stretch' },
  cell: { paddingHorizontal: 6, paddingVertical: 5 },
  divider: { borderRightWidth: 1 },
  products: { flex: 1, minWidth: 0 },
  qty: { width: 54 },
  verified: { width: 68 },
  total: { borderTopWidth: 1 },
  head: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
  text: { fontSize: 13, lineHeight: 17, fontVariant: ['tabular-nums'] },
  small: { fontSize: 11, lineHeight: 15 },
  strong: { fontWeight: '600' },
  right: { textAlign: 'right' },
  more: { fontSize: 12, lineHeight: 16, fontWeight: '600', paddingHorizontal: 6, paddingVertical: 10 },
});
