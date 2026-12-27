import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { SalesAnalyticsPaymentMethod, SalesAnalyticsTopProduct, StockRow } from '@/api';
import { useAppTheme } from '@/shared/theme';
import { Card } from '@/shared/ui';
import { formatCount } from '@/shared/utils';
import { barScalePct, sharePct } from '../calculations';
import { compactShort, dayLabel, monthCalendar, salesAndExpenses, squares, sumOfDays, type DaySales, type ExpenseLine } from '../graphModel';

/** Figma page "New Graphs" (2026-12-27), below the sales card. The website's twins are in `branch-v2/GraphCards.tsx`. */

const GOLD = '#B98A2F';
/** Sales bars. */
const barColor = (isDark: boolean) => (isDark ? '#12E2A3' : '#3A9A92');
const pctText = (n: number) => `${n.toFixed(1)}%`;

/** What a card shows while its own answer is missing. */
export type CardState = 'loading' | 'failed' | 'ready';

function GraphCard({ title, note, right, state = 'ready', onRetry, children }: { title: string; note?: string; right?: ReactNode; state?: CardState; onRetry?: () => void; children: ReactNode }) {
  const theme = useAppTheme();
  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text style={[styles.title, { color: theme.colors.text }]}>{title}</Text>
          {note ? <Text style={[styles.note, { color: theme.colors.textSecondary }]}>{note}</Text> : null}
        </View>
        {right}
      </View>
      {state === 'loading' ? (
        <ActivityIndicator color={theme.colors.primary} style={styles.wait} accessibilityLabel={`Loading ${title}`} />
      ) : state === 'failed' ? (
        <View style={styles.wait}>
          <Quiet>This could not load.</Quiet>
          {onRetry ? (
            <Pressable accessibilityRole="button" onPress={onRetry} style={[styles.retry, { borderColor: theme.colors.border }]}>
              <Text style={[styles.strong, { color: theme.colors.text }]}>Try again</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        children
      )}
    </Card>
  );
}

function Quiet({ children }: { children: ReactNode }) {
  const theme = useAppTheme();
  return <Text style={[styles.quiet, { color: theme.colors.textSecondary }]}>{children}</Text>;
}

/** Fill and ink from least to most. In dark mode dark to light, so "more" always stands out from the card. */
const STEPS = [
  ['#E4F1EF', '#11211F'],
  ['#B9DEDA', '#11211F'],
  ['#84C4BD', '#11211F'],
  ['#2F8A83', '#FFFFFF'],
  ['#0B5D5A', '#FFFFFF'],
] as const;
const STEPS_DARK = [
  ['#22332E', '#FFFFFF'],
  ['#1B4F3F', '#FFFFFF'],
  ['#13795A', '#FFFFFF'],
  ['#12E2A3', '#07110E'],
  ['#C6FFE7', '#07110E'],
] as const;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export interface MonthCalendarCardProps {
  days: DaySales[];
  today: string;
  money: (n: number) => string;
}

/** The month as a calendar: the stronger the day's colour, the more it sold. Tap a day to read it. */
export function MonthCalendarCard({ days, today, money }: MonthCalendarCardProps) {
  const theme = useAppTheme();
  const [picked, setPicked] = useState<string | null>(null);
  const steps = theme.isDark ? STEPS_DARK : STEPS;
  const c = monthCalendar(days, today);
  const sold = c.cells.filter((d) => (d.sales ?? 0) > 0);
  const best = sold.reduce<(typeof sold)[number] | null>((b, d) => ((d.sales ?? 0) > (b?.sales ?? 0) ? d : b), null);
  const shown = c.cells.find((d) => d.date === picked) ?? best;
  const slots = [...Array.from({ length: c.blanks }, () => null), ...c.cells];
  while (slots.length % 7) slots.push(null);
  const weeks = Array.from({ length: slots.length / 7 }, (_, i) => slots.slice(i * 7, i * 7 + 7));

  return (
    <GraphCard title={`${MONTHS[Number(today.slice(5, 7)) - 1]}, day by day`} note={`${money(sumOfDays(days, today))} in ${sold.length} ${sold.length === 1 ? 'day' : 'days'}`}>
      <View style={styles.weeks}>
        <View style={styles.week} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {WEEKDAYS.map((d) => (
            <Text key={d} style={[styles.weekday, { color: theme.colors.textSecondary }]}>
              {d}
            </Text>
          ))}
        </View>
        {weeks.map((week, w) => (
          <View key={w} style={styles.week}>
            {week.map((d, i) => {
              if (!d) return <View key={i} style={styles.day} />;
              if (d.sales === null) {
                return (
                  <View key={i} accessible={false} style={[styles.day, styles.dayBox, styles.dayToCome, { borderColor: theme.colors.border }]}>
                    <Text style={[styles.dayText, styles.dayPlain, { color: theme.colors.textFaint }]}>{d.day}</Text>
                  </View>
                );
              }
              const step = d.level === null ? null : steps[d.level];
              return (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  accessibilityLabel={`${dayLabel(d.date)}, ${d.sales > 0 ? money(d.sales) : 'no sales'}${d.date === today ? ', today' : ''}`}
                  onPress={() => setPicked((p) => (p === d.date ? null : d.date))}
                  style={[
                    styles.day,
                    styles.dayBox,
                    step ? { backgroundColor: step[0] } : { borderWidth: 1, borderColor: theme.colors.border },
                    d.date === today && styles.today,
                    d.date === picked && { borderWidth: 2, borderColor: theme.colors.text },
                  ]}>
                  <Text style={[styles.dayText, { color: step ? step[1] : theme.colors.textSecondary }]}>{d.day}</Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <View style={styles.foot}>
        <Text style={[styles.note, styles.footText, { color: theme.colors.textSecondary }]} accessibilityLiveRegion="polite">
          {shown ? `${picked ? '' : 'Best day: '}${dayLabel(shown.date)} · ${shown.sales ? money(shown.sales) : 'no sales'}` : 'No sales yet this month.'}
        </Text>
        {sold.length > 1 ? (
          <View style={styles.scale}>
            <Text style={[styles.tiny, { color: theme.colors.textSecondary }]}>{compactShort(c.low)}</Text>
            {steps.map(([fill]) => (
              <View key={fill} style={[styles.scaleBox, { backgroundColor: fill }]} />
            ))}
            <Text style={[styles.tiny, { color: theme.colors.textSecondary }]}>{compactShort(c.high)}</Text>
          </View>
        ) : null}
      </View>
    </GraphCard>
  );
}

export interface SalesAndExpensesCardProps {
  days: DaySales[];
  expenses: ExpenseLine[];
  today: string;
  money: (n: number) => string;
  state: CardState;
  onRetry: () => void;
}

const BARS = 180;

/** Seven days: sales up from the line, expenses down, both on one scale. */
export function SalesAndExpensesCard({ days, expenses, today, money, state, onRetry }: SalesAndExpensesCardProps) {
  const theme = useAppTheme();
  const [picked, setPicked] = useState<string | null>(null);
  const rows = salesAndExpenses(days, expenses, today);
  const up = Math.max(0, ...rows.map((r) => r.sales));
  const down = Math.max(0, ...rows.map((r) => r.expenses));
  const all = up + down;
  const tall = (n: number) => (n > 0 ? Math.max(2, (n / all) * BARS) : 0);
  const shown = rows.find((r) => r.date === picked);
  const sales = shown ? shown.sales : rows.reduce((n, r) => n + r.sales, 0);
  const spent = shown ? shown.expenses : rows.reduce((n, r) => n + r.expenses, 0);

  return (
    <GraphCard
      title="Sales and expenses"
      note="Last 7 days"
      state={state}
      onRetry={onRetry}
      right={
        <View style={styles.legend}>
          <Swatch color={barColor(theme.isDark)} label="Sales" />
          <Swatch color={GOLD} label="Expenses" />
        </View>
      }>
      {all === 0 ? (
        <Quiet>No sales or expenses in the last 7 days.</Quiet>
      ) : (
        <>
          <View style={styles.columns}>
            {rows.map((r) => {
              const now = r.date === today;
              return (
                <Pressable
                  key={r.date}
                  accessibilityRole="button"
                  accessibilityLabel={`${r.title}, sales ${money(r.sales)}, expenses ${money(r.expenses)}`}
                  onPress={() => setPicked((p) => (p === r.date ? null : r.date))}
                  style={[styles.column, now && { backgroundColor: theme.isDark ? '#24302D' : '#E4F1EF' }, r.date === picked && { borderColor: theme.colors.text }]}>
                  <View style={[styles.up, { height: tall(up) + 18 }]}>
                    <Text style={[styles.barText, styles.strong, { color: theme.colors.text }]} numberOfLines={1}>
                      {r.sales > 0 ? compactShort(r.sales) : ''}
                    </Text>
                    <View style={[styles.barUp, { height: tall(r.sales), backgroundColor: now ? (theme.isDark ? '#A7FED9' : '#0B5D5A') : barColor(theme.isDark) }]} />
                  </View>
                  <View style={[styles.zero, { backgroundColor: theme.colors.textFaint }]} />
                  <View style={{ height: tall(down) + 18 }}>
                    <View style={[styles.barDown, { height: tall(r.expenses) }]} />
                    <Text style={[styles.barText, { color: theme.colors.textSecondary }]} numberOfLines={1}>
                      {r.expenses > 0 ? compactShort(r.expenses) : ''}
                    </Text>
                  </View>
                  <Text style={[styles.barText, now ? [styles.strong, { color: theme.colors.text }] : { color: theme.colors.textSecondary }]} numberOfLines={1}>
                    {now ? 'Today' : r.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={[styles.note, { color: theme.colors.textSecondary }]} accessibilityLiveRegion="polite">
            {shown ? shown.title : 'All 7 days'} · sales {money(sales)} · expenses {money(spent)}
          </Text>
        </>
      )}
    </GraphCard>
  );
}

function Swatch({ color, label }: { color: string; label: string }) {
  const theme = useAppTheme();
  return (
    <View style={styles.swatch}>
      <View style={[styles.swatchBox, { backgroundColor: color }]} />
      <Text style={[styles.tiny, { color: theme.colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

/** Light and dark fill. A method keeps its colour whatever its place in the list. */
const PAY_COLOR: Record<string, readonly [string, string]> = {
  cash: ['#0B5D5A', '#12E2A3'],
  easypaisa: ['#3A9A92', '#AEA7FE'],
  bank_account: ['#A3D3CD', '#7DD0FF'],
  foodpanda: ['#D8B26A', '#FF8A80'],
};
const PAY_OTHER = ['#7B8C8A', '#8FA3A0'] as const;

export interface PaymentSquaresCardProps {
  methods: SalesAnalyticsPaymentMethod[];
  label: (method: string) => string;
  note: string;
  money: (n: number) => string;
}

/** 100 squares, each one per cent of the money taken. */
export function PaymentSquaresCard({ methods, label, note, money }: PaymentSquaresCardProps) {
  const theme = useAppTheme();
  const taken = methods.filter((m) => m.total > 0);
  const total = taken.reduce((n, m) => n + m.total, 0);
  const counts = squares(taken.map((m) => m.total));
  const cells = taken.flatMap((m, i) => Array.from({ length: counts[i] }, () => m.method));
  const color = (m: string) => (PAY_COLOR[m] ?? PAY_OTHER)[theme.isDark ? 1 : 0];
  const pct = (m: SalesAnalyticsPaymentMethod) => pctText(sharePct(m.total, total) ?? 0);

  return (
    <GraphCard title="Payment methods" note={total > 0 ? `${note} · each square is 1%` : note}>
      {total === 0 ? (
        <Quiet>No payments yet.</Quiet>
      ) : (
        <>
          <View accessible accessibilityRole="image" accessibilityLabel={taken.map((m) => `${label(m.method)} ${pct(m)}`).join(', ')} style={styles.squares}>
            {[0, 1, 2, 3, 4].map((r) => (
              <View key={r} style={styles.squareRow}>
                {cells.slice(r * 20, r * 20 + 20).map((m, i) => (
                  <View key={i} style={[styles.square, { backgroundColor: color(m) }]} />
                ))}
              </View>
            ))}
          </View>
          <View>
            {taken.map((m, i) => (
              <View key={m.method} style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: theme.colors.border }]}>
                <View style={[styles.swatchBox, { backgroundColor: color(m.method) }]} />
                <Text style={[styles.rowName, { color: theme.colors.text }]} numberOfLines={1}>
                  {label(m.method)}
                </Text>
                <Text style={[styles.rowText, { color: theme.colors.textSecondary }]}>{pct(m)}</Text>
                <Text style={[styles.rowText, styles.strong, styles.rowAmount, { color: theme.colors.text }]}>{money(m.total)}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </GraphCard>
  );
}

export interface ExpenseRingCardProps {
  groups: { name: string; amount: number }[];
  /** Sales of the same days. */
  sales: number;
  note: string;
  money: (n: number) => string;
  state: CardState;
  onRetry: () => void;
}

const ARC = 'M12,84 A72,72 0 0 1 156,84';
const ARC_LENGTH = Math.PI * 72;

/** Expenses as a share of the same days' sales, and what they went on. */
export function ExpenseRingCard({ groups, sales, note, money, state, onRetry }: ExpenseRingCardProps) {
  const theme = useAppTheme();
  const total = groups.reduce((n, g) => n + g.amount, 0);
  const pct = sharePct(total, sales);
  const rows = [{ name: 'All expenses', amount: total }, ...groups];

  return (
    <GraphCard title="Expenses" note={note} state={state} onRetry={onRetry}>
      {total === 0 ? (
        <Quiet>No expenses yet.</Quiet>
      ) : (
        <>
          <View accessible accessibilityLabel={pct === null ? `Expenses ${money(total)}, no sales to compare with` : `Expenses are ${pctText(pct)} of sales`} style={styles.ring}>
            <Svg width={190} height={104} viewBox="0 0 168 92">
              <Path d={ARC} fill="none" stroke={theme.isDark ? '#24302D' : '#E4F1EF'} strokeWidth="14" strokeLinecap="round" />
              {pct !== null ? <Path d={ARC} fill="none" stroke={GOLD} strokeWidth="14" strokeLinecap="round" strokeDasharray={[(Math.min(100, pct) / 100) * ARC_LENGTH, ARC_LENGTH * 2]} /> : null}
            </Svg>
            <View style={styles.ringText}>
              <Text style={[styles.ringPct, { color: theme.colors.text }]}>{pct === null ? '—' : pctText(pct)}</Text>
              <Text style={[styles.tiny, { color: theme.colors.textSecondary }]}>of sales</Text>
            </View>
          </View>
          <View>
            {rows.map((g, i) => (
              <View key={g.name} style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: theme.colors.border }]}>
                <Text style={[styles.rowName, i === 0 && styles.strong, { color: theme.colors.text }]} numberOfLines={1}>
                  {g.name}
                </Text>
                <Text style={[styles.rowText, styles.strong, { color: theme.colors.text }]}>{money(g.amount)}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </GraphCard>
  );
}

export type BestSellersMetric = 'sales' | 'qty';

export interface BestSellersCardProps {
  products: SalesAnalyticsTopProduct[];
  /** Rank and measure by money or by pieces. */
  metric: BestSellersMetric;
  note: string;
  money: (n: number) => string;
  right?: ReactNode;
}

/** A thin bar ending in a dot for each product, the first one darkest. */
export function BestSellersCard({ products, metric, note, money, right }: BestSellersCardProps) {
  const theme = useAppTheme();
  const rows = [...products].sort((a, b) => b[metric] - a[metric]);
  const max = Math.max(0, ...rows.map((p) => p[metric]));
  const sold = (p: SalesAnalyticsTopProduct) => `${formatCount(p.qty, 'topProducts.qty')} sold`;
  const first = theme.isDark ? '#A7FED9' : '#0B5D5A';

  return (
    <GraphCard title="Top selling products" note={note} right={right}>
      {rows.length === 0 ? (
        <Quiet>Nothing sold yet.</Quiet>
      ) : (
        <View style={styles.list}>
          {rows.map((p, i) => {
            const fill = i === 0 ? first : barColor(theme.isDark);
            return (
              <View key={p.productId || p.productName}>
                <View style={styles.between}>
                  <Text style={[styles.rowName, { color: theme.colors.text }]} numberOfLines={1}>
                    {p.productName}
                  </Text>
                  <Text style={[styles.rowText, styles.strong, { color: theme.colors.text }]}>{metric === 'qty' ? sold(p) : money(p.sales)}</Text>
                </View>
                <View style={styles.stick} accessible={false}>
                  <View style={[styles.stickLine, { width: `${barScalePct(p[metric], max)}%`, backgroundColor: fill }]}>
                    <View style={[styles.stickDot, { backgroundColor: fill }]} />
                  </View>
                </View>
                <Text style={[styles.tiny, { color: theme.colors.textSecondary }]}>{metric === 'qty' ? money(p.sales) : sold(p)}</Text>
              </View>
            );
          })}
        </View>
      )}
    </GraphCard>
  );
}

/** The limit the server itself warns at: `LOW_STOCK_THRESHOLD` in the backend's shared/utils/stock.ts. */
export const LOW_STOCK_LIMIT = 5;
const LOW_SHOWN = 6;

export interface LowStockCardProps {
  rows: StockRow[];
  state: CardState;
  onRetry: () => void;
  onOpen: () => void;
}

/** Products under the limit, fewest first. One the shop neither held nor received today is not low. */
export function LowStockCard({ rows, state, onRetry, onOpen }: LowStockCardProps) {
  const theme = useAppTheme();
  const low = rows.filter((r) => r.isActive && (r.opening > 0 || r.newQty > 0 || r.balance > 0) && r.balance < LOW_STOCK_LIMIT).sort((a, b) => a.balance - b.balance);
  const note = low.length === 0 ? `Every product has ${LOW_STOCK_LIMIT} or more left` : `${low.length} ${low.length === 1 ? 'product has' : 'products have'} fewer than ${LOW_STOCK_LIMIT} left`;

  return (
    <GraphCard
      title="Low stock"
      note={state === 'ready' ? note : 'Pieces left today'}
      state={state}
      onRetry={onRetry}
      right={
        <Pressable accessibilityRole="link" onPress={onOpen} hitSlop={12}>
          <Text style={[styles.rowText, styles.strong, { color: theme.colors.primary }]}>{low.length > LOW_SHOWN ? `All ${low.length}` : 'All stock'}</Text>
        </Pressable>
      }>
      {low.length > 0 ? (
        <View style={styles.list}>
          {low.slice(0, LOW_SHOWN).map((r) => (
            <View key={r.productId}>
              <View style={styles.between}>
                <Text style={[styles.rowName, { color: theme.colors.text }]} numberOfLines={1}>
                  {r.productName}
                </Text>
                <Text style={[styles.rowText, styles.strong, { color: theme.colors.text }]}>{r.balance <= 0 ? 'None left' : `${formatCount(r.balance, 'stock.balance')} left`}</Text>
              </View>
              <View style={[styles.track, { backgroundColor: theme.isDark ? '#24302D' : '#EFF5F4' }]}>
                <View style={[styles.trackFill, { width: `${barScalePct(r.balance, LOW_STOCK_LIMIT)}%`, backgroundColor: r.balance <= LOW_STOCK_LIMIT / 2 ? GOLD : barColor(theme.isDark) }]} />
              </View>
              <Text style={[styles.tiny, { color: theme.colors.textSecondary }]}>
                {formatCount(LOW_STOCK_LIMIT - Math.max(0, r.balance), 'stock.below')} below the limit of {LOW_STOCK_LIMIT}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </GraphCard>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  headText: { flexShrink: 1 },
  title: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  note: { fontSize: 13, lineHeight: 18 },
  tiny: { fontSize: 12, lineHeight: 16, fontVariant: ['tabular-nums'] },
  strong: { fontWeight: '600' },
  quiet: { fontSize: 14, lineHeight: 20, paddingVertical: 14, textAlign: 'center' },
  wait: { minHeight: 120, alignItems: 'center', justifyContent: 'center' },
  retry: { height: 40, paddingHorizontal: 18, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  weeks: { gap: 4 },
  week: { flexDirection: 'row', gap: 4 },
  weekday: { flex: 1, textAlign: 'center', fontSize: 11, lineHeight: 16 },
  day: { flex: 1, height: 40 },
  dayBox: { borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  dayToCome: { borderWidth: 1, borderStyle: 'dashed' },
  today: { borderWidth: 3, borderColor: '#D8B26A' },
  dayText: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  dayPlain: { fontWeight: '400' },
  foot: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', columnGap: 12, rowGap: 6 },
  footText: { flexShrink: 1 },
  scale: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  scaleBox: { width: 14, height: 10, borderRadius: 3 },
  legend: { flexDirection: 'row', gap: 12, paddingTop: 3 },
  swatch: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  swatchBox: { width: 10, height: 10, borderRadius: 3 },
  columns: { flexDirection: 'row' },
  column: { flex: 1, minWidth: 0, borderRadius: 10, paddingVertical: 4, borderWidth: 1, borderColor: 'transparent' },
  up: { justifyContent: 'flex-end' },
  zero: { height: 1 },
  barText: { fontSize: 11, lineHeight: 16, textAlign: 'center' },
  barUp: { width: '60%', maxWidth: 24, alignSelf: 'center', borderTopLeftRadius: 5, borderTopRightRadius: 5 },
  barDown: { width: '60%', maxWidth: 24, alignSelf: 'center', borderBottomLeftRadius: 5, borderBottomRightRadius: 5, backgroundColor: GOLD, marginTop: 1 },
  squares: { gap: 3 },
  squareRow: { flexDirection: 'row', gap: 3 },
  square: { flex: 1, aspectRatio: 1, borderRadius: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 38 },
  rowName: { flex: 1, minWidth: 0, fontSize: 14, lineHeight: 20, fontWeight: '500' },
  rowText: { fontSize: 14, lineHeight: 20, fontVariant: ['tabular-nums'] },
  rowAmount: { minWidth: 88, textAlign: 'right' },
  ring: { alignSelf: 'center', width: 190, height: 104 },
  ringText: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  ringPct: { fontSize: 24, lineHeight: 28, fontWeight: '600', letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  list: { gap: 14 },
  between: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  stick: { height: 12, justifyContent: 'center', marginTop: 5, marginBottom: 2, paddingRight: 6 },
  stickLine: { height: 2, borderRadius: 1, minWidth: 6, justifyContent: 'center' },
  stickDot: { position: 'absolute', right: -6, width: 12, height: 12, borderRadius: 6 },
  track: { height: 10, borderRadius: 5, overflow: 'hidden', marginTop: 6, marginBottom: 3 },
  trackFill: { height: 10, borderRadius: 5 },
});
