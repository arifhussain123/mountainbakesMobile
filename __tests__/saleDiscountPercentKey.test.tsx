/**
 * @format
 *
 * The phone's number keyboard has no % key, so the New Sale discount field
 * carries its own: one tap turns "10" into "10%" (of the line) and back.
 */
import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { ProductPickerRow, togglePercent } from '@/features/sales/components/ProductPickerRow';
import { resolveDiscount } from '@/features/sales/calculations';
import { ThemeProvider } from '@/shared/theme';

jest.mock('@/shared/ui', () => {
  const { View } = require('react-native');
  return { Card: ({ children }: { children: React.ReactNode }) => <View>{children}</View>, Icon: () => null };
});

describe('New Sale discount % key', () => {
  it('toggles the % and never doubles it', () => {
    expect(togglePercent('10')).toBe('10%');
    expect(togglePercent('10%')).toBe('10');
    expect(togglePercent(' 5%% ')).toBe('5');
    expect(togglePercent('')).toBe('%');
    expect(resolveDiscount(togglePercent('10'), 500)).toBe(50);
  });

  it('the key sends the toggled text to the form', () => {
    const onChangeDiscount = jest.fn();
    let r!: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => {
      r = ReactTestRenderer.create(
        <ThemeProvider>
        <ProductPickerRow
          product={{ id: 'p1', name: 'Cake', price: 500 } as never}
          qty={1}
          discountInput="10"
          availableQty={null}
          lineAmount={500}
          onPressSelect={() => {}}
          onIncrement={() => {}}
          onDecrement={() => {}}
          onChangeDiscount={onChangeDiscount}
          onRemove={() => {}}
        />
        </ThemeProvider>,
      );
    });
    const key = r.root.find((n) => n.props.accessibilityLabel === 'Percent discount' && typeof n.props.onPress === 'function');
    expect(key.props.accessibilityState).toEqual({ selected: false });
    ReactTestRenderer.act(() => key.props.onPress());
    expect(onChangeDiscount).toHaveBeenCalledWith('10%');
  });
});
