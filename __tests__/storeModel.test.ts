/**
 * @format
 */
import type { StorePlanItem, StorePurchaseOrder, StoreSupplier, StoreSupplierPrice } from '@/api/storeTypes';
import {
  arrivedPercent, blankLine, cheaperElsewhere, decimal, digits, draftTotal, filterSuppliers, isDuplicateReceipt, isLate, lineFor, missingOf, newRequestId, orderInput,
  orderLineError, orderTotal, packs, priceChange, receiptInput, receiveLineError, receiveLines, receiveTotal, statusText, supplierErrors, supplierForm, supplierInput, titleCase,
} from '@/features/store/utils/storeModel';

const line = (itemId: string, over: object = {}) => ({
  id: `l-${itemId}`, lineNo: 1, itemId, itemName: 'SUGAR', packageName: 'Bag', packageQty: 50, qtyPackages: 6, expectedPrice: 7400, receivedQtyBase: 0, lineTotal: 44400, unit: 'KG', ...over,
});
const order = (over: object = {}) =>
  ({ id: 'o1', poNo: 'PO-0001', supplierId: 's1', supplierName: 'Al Madina', status: 'sent', expectedDate: '2026-12-25', totalAmount: 44400, lines: [line('sugar')], ...over }) as unknown as StorePurchaseOrder;
const plan = (over: object = {}) =>
  ({ itemId: 'sugar', name: 'SUGAR', baseUnit: 'KG', availableQty: 40, onOrderQty: 0, supplierName: 'Al Madina', packageName: 'Bag', packageQty: 50, price: 7400, suggestedPackages: 3, ...over }) as StorePlanItem;

describe('wording', () => {
  it('names packages and items as people say them', () => {
    expect(packs(1, 'Bag', 50, 'KG')).toBe('1 Bag of 50 KG');
    expect(packs(3, 'Box', 2.5, 'KG')).toBe('3 Boxes of 2.5 KG');
    expect(titleCase('MILK powder McVitie')).toBe('Milk Powder McVitie');
    expect(statusText('pending_approval')).toBe('waiting for Admin');
    expect(orderTotal({ totalAmount: 0 })).toBe('No price yet');
  });
});

describe('suppliers', () => {
  const s = (over: object) => ({ id: '1', name: 'A', supplierCode: 'S-1', isActive: true, phone: null, whatsappNumber: null, contactPerson: null, ...over }) as StoreSupplier;

  it('finds by name or phone, the most bought from first', () => {
    const all = [s({ id: 'a', name: 'Zam Zam', totalAmount: 10 }), s({ id: 'b', name: 'Al Madina', phone: '051-555', totalAmount: 90 }), s({ id: 'c', name: 'Old', isActive: false })];
    expect(filterSuppliers(all, true, '').map((x) => x.id)).toEqual(['b', 'a']);
    expect(filterSuppliers(all, true, '555').map((x) => x.id)).toEqual(['b']);
    expect(filterSuppliers(all, false, '').map((x) => x.id)).toEqual(['c']);
  });

  it('needs a name, and an international WhatsApp number when one is given', () => {
    expect(supplierErrors(supplierForm(null))).toEqual({ name: 'Enter the supplier name' });
    const f = { ...supplierForm(null), name: ' Punjab Mills ', whatsappNumber: '0300 1234567', days: '2' };
    expect(Object.keys(supplierErrors(f))).toEqual(['whatsappNumber']);
    const ok = { ...f, whatsappNumber: '+92 300-1234567' };
    expect(supplierErrors(ok)).toEqual({});
    expect(supplierInput(ok)).toMatchObject({ name: 'Punjab Mills', whatsappNumber: '+923001234567', leadTimeDays: 2, phone: null, isActive: true });
  });

  it('compares prices per unit, so a smaller bag is not a cheaper one', () => {
    const p = { price: 3700, packageQty: 25, previousPrice: 7000, previousPackageQty: 50, otherUnitPrice: 140 } as StoreSupplierPrice;
    expect(priceChange(p)).toBe(5.7);
    expect(priceChange({ ...p, previousPrice: null })).toBeNull();
    expect(priceChange({ ...p, price: 3500 })).toBe(0);
    expect(cheaperElsewhere(p)).toBe(3500);
    expect(cheaperElsewhere({ ...p, otherUnitPrice: 150 })).toBeNull();
  });
});

describe('orders', () => {
  it('knows what is missing, how much arrived and when it is late', () => {
    const o = order({ lines: [line('sugar', { receivedQtyBase: 200 }), line('salt', { qtyPackages: 2, receivedQtyBase: 150 })] });
    expect(o.lines.map(missingOf)).toEqual([100, 0]);
    expect(arrivedPercent(o)).toBe(75);
    expect(isLate(o, '2026-12-26')).toBe(true);
    expect(isLate(o, '2026-12-25')).toBe(false);
    expect(isLate(order({ status: 'received' }), '2026-12-26')).toBe(false);
  });

  it('starts an item in its last package and price, and checks each line', () => {
    const l = lineFor(plan());
    expect(l).toMatchObject({ packageName: 'Bag', holds: '50', count: '3', price: '7400' });
    expect(orderLineError(l, [l], plan())).toBeNull();
    expect(orderLineError(blankLine(), [], undefined)).toBe('Select an item.');
    expect(orderLineError({ ...l, count: '' }, [l], plan())).toBe('Enter how many.');
    expect(orderLineError({ ...l, holds: '2.5' }, [l], plan({ baseUnit: 'PCS' }))).toBe('Whole pcs only.');
    expect(orderLineError(l, [l, lineFor(plan())], plan())).toBe('Sugar is here twice.');
    expect(draftTotal([l, blankLine()])).toBe(22200);
    expect(orderInput('s1', '', ' ', [{ ...l, price: '' }])).toEqual({
      supplierId: 's1', expectedDate: null, notes: null, lines: [{ itemId: 'sugar', packageName: 'Bag', packageQty: 50, qtyPackages: 3, expectedPrice: 0 }],
    });
  });
});

describe('receiving against an order', () => {
  const o = order({ lines: [line('sugar', { receivedQtyBase: 180 }), line('salt', { itemName: 'salt', expectedPrice: 0 }), line('almond', { receivedQtyBase: 300 })] });

  it('fills in what is missing, in whole packages', () => {
    expect(receiveLines(o).map((l) => [l.itemId, l.missing, l.count, l.price])).toEqual([['sugar', 120, '3', '7400'], ['salt', 300, '6', '']]);
  });

  it('leaves out what did not come and asks for the price of what did', () => {
    const [sugar, salt] = receiveLines(o);
    expect(receiveLineError(salt!, '2026-12-26')).toBe('Enter the price paid for one Bag.');
    expect(receiveLineError({ ...salt!, count: '0' }, '2026-12-26')).toBeNull();
    expect(receiveLineError({ ...sugar!, expiry: '2026-12-26' }, '2026-12-26')).toMatch(/after the receiving date/);
    const lines = [{ ...sugar!, count: '2', price: '7500' }, { ...salt!, count: '' }];
    expect(receiveTotal(lines)).toBe(15000);
    expect(receiptInput(o, { date: '2026-12-26', billNo: ' 77 ', remarks: '' }, lines)).toEqual({
      receiptDate: '2026-12-26', supplierId: 's1', supplierName: 'Al Madina', invoiceNo: '77', remarks: null, poId: 'o1',
      lines: [{ itemId: 'sugar', packageName: 'Bag', packageQty: 50, packages: 2, overridePrice: 7500, batchNo: null, expiryDate: null }],
    });
  });

  it('recognises the refusal of a second, same delivery', () => {
    expect(isDuplicateReceipt({ status: 409, details: { code: 'duplicate_receipt' } })).toBe(true);
    expect(isDuplicateReceipt({ status: 409, message: 'x' })).toBe(false);
    expect(isDuplicateReceipt(null)).toBe(false);
  });
});

it('keeps typed figures to figures, and makes the UUID the server asks for', () => {
  expect(decimal('12.345', '12.34', 2)).toBe('12.34');
  expect(decimal('12.', '12', 2)).toBe('12.');
  expect(digits('1a2-3', 2)).toBe('12');
  expect(newRequestId()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  expect(newRequestId()).not.toBe(newRequestId());
});
