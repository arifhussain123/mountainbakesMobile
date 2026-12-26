import { StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { BAR_GRADIENT, CHAMPAGNE_GRADIENT, designType, useAppTheme } from '@/shared/theme';
import { Card } from '@/shared/ui';
import { formatCurrency } from '@/shared/utils';
import { barScalePct } from '../calculations';

export interface SalesVsExpensesBarProps {
  /** The period the figures cover ("Today", "This Week"…), shown as the card's eyebrow. */
  dayLabel: string;
  sales: number;
  discounts: number;
  expenses: number;
  net: number;
}

/**
 * "Sales vs deductions" (CLAUDE.md §16) — Sales, Discounts, Expenses and Net
 * on one shared scale, so a deduction that is small against sales draws small.
 * Money kept is teal, money taken off is champagne.
 */
export function SalesVsExpensesBar({ dayLabel, sales, discounts, expenses, net }: SalesVsExpensesBarProps) {
  const theme = useAppTheme();
  const max = Math.max(1, ...[sales, discounts, expenses, Math.abs(net)].filter(Number.isFinite));
  const ink = theme.colors.text;
  const faint = theme.colors.textFaint;

  const rows = [
    { label: 'Sales', kind: 'Total', value: sales, colors: BAR_GRADIENT },
    { label: 'Discounts', kind: 'Deduction', value: discounts, colors: CHAMPAGNE_GRADIENT },
    { label: 'Expenses', kind: 'Deduction', value: expenses, colors: CHAMPAGNE_GRADIENT },
    { label: 'Net', kind: 'Result', value: net, colors: BAR_GRADIENT },
  ];

  return (
    <Card style={styles.card}>
      <Text style={[designType.eyebrow, { color: faint }]}>{dayLabel}</Text>
      {rows.map((row) => (
        <View key={row.label} style={styles.item}>
          <View style={styles.labelRow}>
            <Text style={[designType.sm, { color: ink, fontWeight: '600' }]}>
              {row.label} <Text style={[designType.xs, { color: faint }]}>{row.kind}</Text>
            </Text>
            <Text style={[designType.amt, { color: ink }]}>{formatCurrency(row.value, `salesVsDeductions.${row.label}`)}</Text>
          </View>
          <View style={[styles.track, { backgroundColor: theme.isDark ? theme.colors.border : '#EDF3F2' }]}>
            <LinearGradient colors={[...row.colors]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.fill, { width: `${barScalePct(Math.abs(row.value), max)}%` }]} />
          </View>
        </View>
      ))}
      <Text style={[designType.xs, { color: faint }]}>Bars share one scale, so a deduction that is small against sales draws small.</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 14 },
  item: { gap: 6 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
});
