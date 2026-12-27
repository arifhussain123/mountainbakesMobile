/**
 * @format
 */
import type { ReactElement } from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Switch, Text } from 'react-native';
import { BestSellersCard, ExpenseRingCard, LowStockCard, MonthCalendarCard, PaymentSquaresCard, SalesAndExpensesCard } from '@/features/dashboard/components/GraphCards';
import { GraphSettingsForm } from '@/features/dashboard/components/GraphSettingsSheet';
import { SalesGraphCard, type SalesGraphCardProps } from '@/features/dashboard/components/SalesGraphCard';
import { DEFAULT_GRAPH, type GraphPoint } from '@/features/dashboard/graphModel';
import { ThemeProvider } from '@/shared/theme';
import type { StockRow } from '@/api';

const money = (n: number) => `Rs. ${Math.round(n).toLocaleString('en-US')}`;
const noop = () => undefined;

let screen: ReactTestRenderer.ReactTestRenderer;
const show = (el: ReactElement) => ReactTestRenderer.act(() => { screen = ReactTestRenderer.create(<ThemeProvider>{el}</ThemeProvider>); });
const texts = () => screen.root.findAllByType(Text).map((t) => [t.props.children].flat(3).filter((c) => typeof c === 'string' || typeof c === 'number').join(''));
const byLabel = (label: string | RegExp) =>
  screen.root.findAll((n) => typeof n.props.onPress === 'function' && (typeof label === 'string' ? n.props.accessibilityLabel === label : label.test(n.props.accessibilityLabel ?? '')))[0];
const press = (label: string | RegExp) => ReactTestRenderer.act(() => byLabel(label).props.onPress());
const pressText = (text: string) =>
  ReactTestRenderer.act(() => {
    let n: ReactTestRenderer.ReactTestInstance | null = screen.root.findAllByType(Text).find((t) => t.props.children === text)!;
    while (n && typeof n.props.onPress !== 'function') n = n.parent;
    n!.props.onPress();
  });
afterEach(() => ReactTestRenderer.act(() => screen.unmount()));

const point = (key: string, value: number | null, before: number | null): GraphPoint => ({ key, label: key, title: `${key} hour`, value, before });
const graph = (over: Partial<SalesGraphCardProps> = {}) => (
  <SalesGraphCard
    title="Sales today" total="Rs. 300" change="4.6% less than yesterday by this time" stats={[{ id: 'o', label: 'Orders', value: '7' }]}
    points={[point('9 AM', 100, 90), point('10 AM', 200, null), point('11 AM', null, 50)]} names={{ value: 'Today', top: 'Busiest hour', before: 'Yesterday' }}
    settings={DEFAULT_GRAPH} onKindChange={noop} onOpenSettings={noop} onExport={noop} exporting={false} money={money} state="ready" onRetry={noop} {...over}
  />
);

describe('SalesGraphCard', () => {
  it('names the highest hour, then the hour that is tapped', () => {
    show(graph());
    expect(texts()).toEqual(expect.arrayContaining(['Rs. 300', '4.6% less than yesterday by this time', 'Busiest hour', 'Yesterday', 'Highest: 10 AM hour, Rs. 200']));
    press('9 AM hour, Rs. 100, Yesterday Rs. 90');
    expect(texts()).toContain('9 AM hour: Rs. 100 · Yesterday Rs. 90');
    press('11 AM hour, still to come, Yesterday Rs. 50');
    expect(texts()).toContain('11 AM hour: still to come · Yesterday Rs. 50');
  });

  it('draws the line type and every value without a broken number', () => {
    show(graph({ settings: { ...DEFAULT_GRAPH, kind: 'line', values: true } }));
    expect(JSON.stringify(screen.toJSON())).not.toMatch(/NaN|undefined|Infinity/);
    expect(texts()).toEqual(expect.arrayContaining(['100', '200']));
  });

  it('says so when there is nothing to draw, and offers another try when it failed', () => {
    show(graph({ points: [] }));
    expect(texts()).toContain('No sales yet.');
    const onRetry = jest.fn();
    ReactTestRenderer.act(() => screen.unmount());
    show(graph({ state: 'failed', onRetry }));
    pressText('Try again');
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('GraphSettingsForm', () => {
  it('changes nothing until Apply, and drops a comparison the period does not have', () => {
    const onApply = jest.fn();
    show(<GraphSettingsForm value={{ ...DEFAULT_GRAPH, compare: 'lastWeek' }} onApply={onApply} />);
    pressText('Line');
    pressText('Month');
    ReactTestRenderer.act(() => screen.root.findAllByType(Switch)[2].props.onValueChange(true));
    expect(onApply).not.toHaveBeenCalled();
    pressText('Apply');
    expect(onApply).toHaveBeenCalledWith({ ...DEFAULT_GRAPH, kind: 'line', span: 'monthly', compare: 'before', values: true });
    pressText('Reset');
    pressText('Apply');
    expect(onApply).toHaveBeenLastCalledWith(DEFAULT_GRAPH);
  });
});

describe('cards', () => {
  const days = [{ date: '2026-12-25', sales: 100 }, { date: '2026-12-26', sales: 400 }, { date: '2026-12-27', sales: 250 }];

  it('shows the month with its best day, and reads the day that is tapped', () => {
    show(<MonthCalendarCard days={days} today="2026-12-27" money={money} />);
    expect(texts()).toEqual(expect.arrayContaining(['December, day by day', 'Rs. 750 in 3 days', 'Best day: Sat 26 Dec · Rs. 400', '31']));
    press('Sun 27 Dec, Rs. 250, today');
    expect(texts()).toContain('Sun 27 Dec · Rs. 250');
  });

  it('adds seven days of sales and expenses', () => {
    show(<SalesAndExpensesCard days={days} expenses={[{ date: '2026-12-26', category: 'Gas', amount: 40 }]} today="2026-12-27" money={money} state="ready" onRetry={noop} />);
    expect(texts()).toContain('All 7 days · sales Rs. 750 · expenses Rs. 40');
    press(/^Sat 26 Dec/);
    expect(texts()).toContain('Sat 26 Dec · sales Rs. 400 · expenses Rs. 40');
  });

  it('gives payments, expenses and best sellers in words as well as colour', () => {
    show(
      <>
        <PaymentSquaresCard methods={[{ method: 'cash', total: 75, count: 3 }, { method: 'easypaisa', total: 25, count: 1 }]} label={(m) => m} note="Today" money={money} />
        <ExpenseRingCard groups={[{ name: 'Gas', amount: 10 }]} sales={100} note="Today" money={money} state="ready" onRetry={noop} />
        <BestSellersCard products={[{ productId: 'a', productName: 'Rusk', categoryName: '', sales: 50, qty: 9 }, { productId: 'b', productName: 'Cake', categoryName: '', sales: 90, qty: 2 }]} metric="qty" note="Today" money={money} />
      </>,
    );
    const t = texts();
    expect(t).toEqual(expect.arrayContaining(['75.0%', 'Rs. 25', '10.0%', 'Gas', '9 sold']));
    expect(t.indexOf('Rusk')).toBeLessThan(t.indexOf('Cake'));
  });

  it('lists only products under the limit that the shop keeps, fewest first', () => {
    const row = (productName: string, balance: number, over: Partial<StockRow> = {}) => ({ productId: productName, productName, stockCode: '', isActive: true, opening: 9, newQty: 0, sold: 0, returned: 0, adjustment: 0, balance, ...over }) as StockRow;
    show(<LowStockCard state="ready" onRetry={noop} onOpen={noop} rows={[row('Milk', 4), row('Bread', 5), row('Cake', 0), row('Old', 1, { isActive: false }), row('Never kept', 0, { opening: 0 })]} />);
    const t = texts();
    expect(t).toEqual(expect.arrayContaining(['2 products have fewer than 5 left', 'None left', '5 below the limit of 5', '1 below the limit of 5']));
    expect(t.indexOf('Cake')).toBeLessThan(t.indexOf('Milk'));
    for (const n of ['Bread', 'Old', 'Never kept']) expect(t).not.toContain(n);
  });
});
