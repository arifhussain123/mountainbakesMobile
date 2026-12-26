/**
 * @format
 */
import ReactTestRenderer from 'react-test-renderer';
import { Text } from 'react-native';
import { SaleTable, type SaleTableProps } from '@/features/sales/components/SaleTable';
import { ThemeProvider } from '@/shared/theme';
import type { Order } from '@/api';

const item = (productName: string, qty: number, unitPrice = 50, discount = 0) => ({
  productId: productName, productName, qty, unitPrice, discount, lineTotal: qty * unitPrice - discount, categoryId: null, categoryName: null,
});
const sale = (over: Partial<Order> = {}): Order => ({
  id: '1', orderNumber: 'MB-011162', branchId: 'b', branchName: 'Branch', customerName: '', customerPhone: '', status: 'delivered', paymentMethod: 'cash',
  subtotal: 50, discountTotal: 0, taxAmount: 0, grandTotal: 50, receivedCash: null, cashReturned: null, notes: '', businessDate: '2026-12-27',
  createdAt: '2026-12-27T09:15:00.000Z', items: [item('Chocolate Balls', 1)], ...over,
});

describe('SaleTable', () => {
  let screen: ReactTestRenderer.ReactTestRenderer;
  const show = (props: SaleTableProps) => ReactTestRenderer.act(() => { screen = ReactTestRenderer.create(<ThemeProvider><SaleTable {...props} /></ThemeProvider>); });
  const texts = () => screen.root.findAllByType(Text).map((t) => [t.props.children].flat().join(''));
  const press = (label: string) => ReactTestRenderer.act(() => screen.root.findAllByType(Text).find((t) => t.props.children === label)!.props.onPress());
  afterEach(() => ReactTestRenderer.act(() => screen.unmount()));

  it('holds all seven fields and the time in one table', () => {
    show({ order: sale() });
    expect(texts().slice(0, 6)).toEqual(['Customer / Sale ID', 'Products', 'Quantity', 'Amount', 'Payment Method', 'Comment']);
    expect(texts().slice(6)).toEqual(['Walking Customer', 'MB-011162', expect.stringMatching(/\d:15/), 'Chocolate Balls', '1', 'Rs. 50', 'Cash', '—']);
  });

  it('keeps each product beside its own quantity, and opens the rest on request', () => {
    show({ order: sale({ items: ['A', 'B', 'C', 'D', 'E', 'F'].map((n, i) => item(n, i + 1)) }) });
    expect(texts()).toEqual(expect.arrayContaining(['A', '1', 'D', '4', '+2 more']));
    expect(texts()).not.toContain('E');
    press('+2 more');
    expect(texts().join('|')).toContain('E|5|F|');
    press('Show less');
    expect(texts()).not.toContain('E');
  });

  it('shows a long name and a large amount in full, and can open a long comment', () => {
    const name = 'Special Chocolate Fudge Celebration Cake With Fresh Cream 5 Pound';
    const notes = 'Deliver to the back gate after the evening prayer and call before arriving.';
    show({ order: sale({ items: [item(name, 12)], grandTotal: 1234567.5, notes }) });
    expect(texts()).toEqual(expect.arrayContaining([name, 'Rs. 1,234,567.5', notes, 'Show more']));
    press('Show more');
    expect(screen.root.findAllByType(Text).find((t) => t.props.children === notes)!.props.numberOfLines).toBeUndefined();
  });

  it('opens the sale when pressed', () => {
    const onPress = jest.fn();
    show({ order: sale(), onPress });
    ReactTestRenderer.act(() => screen.root.findAll((n) => n.props.accessibilityHint === 'Opens this sale' && n.props.onPress)[0].props.onPress());
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('says No Charge for a staff sale', () => {
    show({ order: sale({ paymentMethod: 'staff', notes: 'Staff tea' }) });
    expect(texts()).toEqual(expect.arrayContaining(['No Charge', 'Staff', 'Staff tea']));
  });

  it('adds the phone number and line prices on the sale\'s own screen', () => {
    show({ order: sale({ customerPhone: '0300', items: [item('Bread', 2, 100, 20)] }), detailed: true });
    expect(texts()).toEqual(expect.arrayContaining(['0300', '2 × Rs.\u00a0100 − Rs.\u00a020 disc. = Rs.\u00a0180']));
  });
});
