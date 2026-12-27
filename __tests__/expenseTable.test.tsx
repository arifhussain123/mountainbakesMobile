/**
 * @format
 */
import ReactTestRenderer from 'react-test-renderer';
import { Text } from 'react-native';
import { ExpenseTable } from '@/features/expenses/components/ExpenseTable';
import { openNewQuery } from '@/navigation';
import { ThemeProvider } from '@/shared/theme';
import type { Expense } from '@/api';

jest.mock('@/navigation', () => ({ openNewQuery: jest.fn() }));

const expense = (over: Partial<Expense> = {}): Expense => ({
  id: '1', expenseNumber: 'EXP-000123', branchId: 'b', branchName: 'Branch', date: '2026-12-27', category: 'Transport', description: 'Rickshaw',
  paymentMethod: 'cash', amount: 450, remarks: '', createdBy: 'u', createdByName: 'User', createdAt: '2026-12-27T09:15:00.000Z', ...over,
});

describe('ExpenseTable', () => {
  let screen: ReactTestRenderer.ReactTestRenderer;
  const show = (e: Expense) => ReactTestRenderer.act(() => { screen = ReactTestRenderer.create(<ThemeProvider><ExpenseTable expense={e} /></ThemeProvider>); });
  const texts = () => screen.root.findAllByType(Text).map((t) => [t.props.children].flat().join(''));
  afterEach(() => ReactTestRenderer.act(() => screen.unmount()));

  it('holds every field in one table', () => {
    show(expense());
    expect(texts()).toEqual([
      'Description / Expense ID', 'Category', 'Amount', 'Payment Method', 'Remarks',
      'Rickshaw', 'EXP-000123', expect.stringMatching(/27.* · \d+:15/), 'Transport', 'Rs. 450', 'Cash', '—',
    ]);
  });

  it('keeps a long description and a large amount whole, and opens long remarks', () => {
    const description = 'Repair of the front counter glass and the delivery bicycle after the storm';
    const remarks = 'Paid in two parts, the second one after the evening shift was closed.';
    show(expense({ description, remarks, amount: 1234567.5, paymentMethod: 'easypaisa' }));
    expect(texts()).toEqual(expect.arrayContaining([description, 'Rs. 1,234,567.5', 'Easypaisa', remarks, 'Show more']));
    ReactTestRenderer.act(() => screen.root.findAllByType(Text).find((t) => t.props.children === 'Show more')!.props.onPress());
    expect(screen.root.findAllByType(Text).find((t) => t.props.children === remarks)!.props.numberOfLines).toBeUndefined();
  });

  it('can still report an issue with the expense', () => {
    show(expense());
    ReactTestRenderer.act(() => screen.root.findAll((n) => n.props.accessibilityLabel === 'Report an issue with EXP-000123' && typeof n.props.onPress === 'function')[0].props.onPress());
    expect(openNewQuery).toHaveBeenCalledWith('EXP-000123');
  });
});
