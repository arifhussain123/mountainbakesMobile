import type { ReactNode } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { getBusinessDate, useStoreMe } from '@/api';
import { useNotificationBellAction } from '@/features/notifications';
import { openDrawer } from '@/navigation';
import { designType, useAppTheme } from '@/shared/theme';
import { Card, HeroSurface, useHeroInk, type AppHeaderAction } from '@/shared/ui';

/** The server's business date and what this account may do. */
export function useStoreSession(): { today: string; isApprover: boolean } {
  const me = useStoreMe();
  return { today: me.data?.businessDate ?? getBusinessDate(), isApprover: me.data?.can['plan.approve'] === true };
}

/** Bell and menu, on the two list pages. */
export function useStoreHeaderActions(): AppHeaderAction[] {
  return [useNotificationBellAction(), { icon: 'menu', onPress: openDrawer, accessibilityLabel: 'Open menu' }];
}

/** The mint card on top of a supplier or an order. */
export function StoreHero({ title, lines, phone, figure, figureLabel, badge }: { title: string; lines: string[]; phone?: string | null; figure: string; figureLabel?: string; badge?: ReactNode }) {
  const { ink, muted } = useHeroInk();
  return (
    <HeroSurface style={styles.hero}>
      {badge ? <View style={styles.badge}>{badge}</View> : null}
      <Text accessibilityRole="header" style={[designType.h2, { color: ink }]}>{title}</Text>
      {lines.filter(Boolean).map((l) => (
        <Text key={l} style={[designType.sm, { color: muted }]}>{l}</Text>
      ))}
      {phone ? (
        <Text accessibilityRole="link" accessibilityLabel={`Call ${phone}`} onPress={() => void Linking.openURL(`tel:${phone.replace(/[^+\d]/g, '')}`)} style={[designType.h3, styles.phone, { color: ink }]}>
          {phone}
        </Text>
      ) : null}
      <Text style={[designType.h1, styles.figure, { color: ink }]}>{figure}</Text>
      {figureLabel ? <Text style={[designType.sm, { color: muted }]}>{figureLabel}</Text> : null}
    </HeroSurface>
  );
}

export function StoreCard({ title, note, children }: { title?: string; note?: string; children: ReactNode }) {
  const theme = useAppTheme();
  return (
    <Card>
      {title ? <Text accessibilityRole="header" style={[designType.h3, { color: theme.colors.text }]}>{title}</Text> : null}
      {note ? <Text style={[designType.sm, { color: theme.colors.textSecondary, marginTop: 2 }]}>{note}</Text> : null}
      {children}
    </Card>
  );
}

/** Name and small print on the left, a figure on the right; a line above every row but the first. */
export function StoreRow({ title, sub, value, first, children }: { title: string; sub?: string; value?: string; first?: boolean; children?: ReactNode }) {
  const theme = useAppTheme();
  return (
    <View style={[styles.row, first ? null : { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.colors.border }]}>
      <View style={styles.rowText}>
        <Text style={[designType.h3s, { color: theme.colors.text }]}>{title}</Text>
        {sub ? <Text style={[designType.sm, { color: theme.colors.textSecondary }]}>{sub}</Text> : null}
        {children}
      </View>
      {value ? <Text style={[designType.amt, styles.value, { color: theme.colors.text }]}>{value}</Text> : null}
    </View>
  );
}

/** A few bars with their figures; the newest is brightest. */
export function StoreBars({ rows }: { rows: Array<{ key: string; label: string; value: number }> }) {
  const theme = useAppTheme();
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <View style={styles.bars}>
      {rows.map((r, i) => {
        const last = i === rows.length - 1;
        const text = r.value ? Math.round(r.value).toLocaleString('en-US') : '';
        return (
          <View key={r.key} style={styles.bar} accessible accessibilityLabel={`${r.label}: ${text || 0} rupees`}>
            <Text style={[styles.barValue, { color: theme.colors.text }]} numberOfLines={1} adjustsFontSizeToFit>{text}</Text>
            <View style={[styles.barFill, { height: Math.max(r.value ? 3 : 0, (r.value / max) * 90), backgroundColor: last ? theme.colors.primary : theme.isDark ? '#3B6658' : '#A9D6D0' }]} />
            <Text style={[designType.xs, { color: theme.colors.textSecondary }]} numberOfLines={1}>{r.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

export const pageStyle = { padding: 16, paddingBottom: 40, gap: 14 } as const;

const styles = StyleSheet.create({
  hero: { gap: 3 },
  // Dark behind the pill: its bright dark-mode text would not read on the mint card.
  badge: { alignSelf: 'flex-start', marginBottom: 6, borderRadius: 12, backgroundColor: '#07110E' },
  phone: { textDecorationLine: 'underline', paddingVertical: 8 },
  figure: { marginTop: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 12 },
  rowText: { flex: 1, minWidth: 0, gap: 2 },
  value: { textAlign: 'right' },
  bars: { flexDirection: 'row', gap: 6, marginTop: 14, alignItems: 'flex-end' },
  bar: { flex: 1, alignItems: 'center', gap: 4, minWidth: 0 },
  barValue: { fontSize: 11, fontWeight: '700' },
  barFill: { width: 26, borderTopLeftRadius: 6, borderTopRightRadius: 6 },
});
