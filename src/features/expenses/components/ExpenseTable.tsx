import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native';
import { openNewQuery } from '@/navigation';
import { FLAT_CARD, tintFill, useAppTheme } from '@/shared/theme';
import { Card, Icon } from '@/shared/ui';
import { formatCurrency, formatDisplayDate, formatDisplayTime } from '@/shared/utils';
import type { Expense } from '@/api';

export interface ExpenseTableProps {
  expense: Expense;
}

const PAYMENT_LABEL: Record<Expense['paymentMethod'], string> = { cash: 'Cash', easypaisa: 'Easypaisa' };

/** Longer remarks than this get a "Show more". */
const LONG_REMARKS = 50;
/** Large system text still grows, but not past what the columns can hold. */
const MAX_FONT_SCALE = 1.3;

const column = (width: number): ViewStyle => ({ flexGrow: width, flexShrink: 0, flexBasis: width });
/**
 * Same plan as the Sales list's `SaleTable`: the first three (318) fit a 360pt
 * phone's list, the rest is reached by scrolling the table sideways, and wider
 * screens share out the spare room in the same proportions.
 */
const COLUMN = { description: column(134), category: column(98), amount: column(86), payment: column(82), remarks: column(120) };
const TABLE_WIDTH = 520;

/** One shop expense as a single table: a heading row and one row holding all of its information. */
export function ExpenseTable({ expense }: ExpenseTableProps) {
  const theme = useAppTheme();
  const [open, setOpen] = useState(false);

  const line = { borderColor: theme.colors.border };
  const ink = { color: theme.colors.text };
  const faint = { color: theme.colors.textSecondary };
  const accent = { color: theme.colors.primary };

  const time = formatDisplayTime(expense.createdAt);
  const remarks = expense.remarks?.trim() ?? '';
  const payment = PAYMENT_LABEL[expense.paymentMethod] ?? expense.paymentMethod;

  const head = (label: string, width: ViewStyle, last = false, align?: TextStyle) => (
    <View style={[styles.cell, styles.headCell, width, line, !last && styles.divider]}>
      <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.head, accent, align]}>
        {label}
      </Text>
    </View>
  );

  return (
    <Card style={[FLAT_CARD, styles.card]}>
      <ScrollView horizontal bounces={false} persistentScrollbar nestedScrollEnabled contentContainerStyle={styles.scroll}>
        <View style={styles.table}>
          <View style={[styles.row, styles.headRow, line, { backgroundColor: tintFill(theme) }]}>
            {head('Description / Expense ID', COLUMN.description)}
            {head('Category', COLUMN.category)}
            {head('Amount', COLUMN.amount, false, styles.right)}
            {head('Payment Method', COLUMN.payment)}
            {head('Remarks', COLUMN.remarks, true)}
          </View>

          <View style={styles.row}>
            <View style={[styles.cell, COLUMN.description, styles.divider, line]}>
              <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.text, styles.strong, ink]}>{expense.description || '—'}</Text>
              <View style={styles.idRow}>
                <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.small, faint]}>{expense.expenseNumber}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Report an issue with ${expense.expenseNumber}`}
                  hitSlop={12}
                  onPress={() => openNewQuery(expense.expenseNumber)}>
                  <Icon name="flag" size={13} color={theme.colors.textSecondary} />
                </Pressable>
              </View>
              {/* The expense's own business date, then the time it was entered. */}
              <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.small, faint]}>{[formatDisplayDate(expense.date), time].filter(Boolean).join(' · ')}</Text>
            </View>
            <View style={[styles.cell, COLUMN.category, styles.divider, line]}>
              <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.text, ink]}>{expense.category || '—'}</Text>
            </View>
            <View style={[styles.cell, COLUMN.amount, styles.divider, line]}>
              <Text maxFontSizeMultiplier={MAX_FONT_SCALE} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.text, styles.strong, styles.right, styles.number, accent]}>
                {formatCurrency(expense.amount)}
              </Text>
            </View>
            <View style={[styles.cell, COLUMN.payment, styles.divider, line]}>
              <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.text, ink]}>{payment}</Text>
            </View>
            <View style={[styles.cell, COLUMN.remarks]}>
              <Text maxFontSizeMultiplier={MAX_FONT_SCALE} numberOfLines={open ? undefined : 3} style={[styles.text, remarks ? ink : faint]}>
                {remarks || '—'}
              </Text>
              {remarks.length > LONG_REMARKS ? (
                <Text accessibilityRole="button" suppressHighlighting onPress={() => setOpen((v) => !v)} maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.small, styles.strong, accent]}>
                  {open ? 'Show less' : 'Show more'}
                </Text>
              ) : null}
            </View>
          </View>
        </View>
      </ScrollView>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 0, borderRadius: 16, overflow: 'hidden', marginBottom: 12 },
  scroll: { flexGrow: 1 },
  table: { flexGrow: 1, minWidth: TABLE_WIDTH },
  row: { flexDirection: 'row', alignItems: 'stretch' },
  headRow: { borderBottomWidth: 1 },
  headCell: { paddingVertical: 7, justifyContent: 'center' },
  cell: { paddingHorizontal: 6, paddingVertical: 10 },
  divider: { borderRightWidth: 1 },
  idRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  head: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
  text: { fontSize: 13, lineHeight: 17 },
  small: { fontSize: 11, lineHeight: 15 },
  strong: { fontWeight: '600' },
  right: { textAlign: 'right' },
  number: { fontVariant: ['tabular-nums'] },
});
