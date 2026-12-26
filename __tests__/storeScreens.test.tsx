/**
 * @format
 */
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Alert, Text, TextInput } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/api';
import * as storeService from '@/api/services/storeService';
import { StoreNewOrderScreen, StoreOrderDetailScreen, StoreReceiveOrderScreen } from '@/features/store';
import { ThemeProvider } from '@/shared/theme';

const mockNav = { navigate: jest.fn(), replace: jest.fn(), popTo: jest.fn(), goBack: jest.fn() };
let mockParams: object | undefined;
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => mockNav,
  useRoute: () => ({ params: mockParams }),
}));
jest.mock('@/api/services/storeService');
// The bell and the menu pull in the whole app; these screens only need the route names.
jest.mock('@/features/notifications', () => ({ useNotificationBellAction: () => ({ icon: 'bell', onPress: () => {}, accessibilityLabel: 'Notifications' }) }));
jest.mock('@/navigation', () => ({ Routes: jest.requireActual('@/navigation/routes').Routes, openDrawer: jest.fn() }));
jest.mock('react-native-image-picker', () => ({ launchCamera: jest.fn(), launchImageLibrary: jest.fn() }));
const api = jest.mocked(storeService);

const line = (itemId: string, itemName: string, over: object = {}) => ({
  id: itemId, lineNo: 1, itemId, itemName, packageName: 'Bag', packageQty: 50, qtyPackages: 4, expectedPrice: 7400, receivedQtyBase: 0, lineTotal: 29600, unit: 'KG', ...over,
});
const order = (over: object = {}) =>
  ({
    id: 'o1', poNo: 'PO-0001', supplierId: 's1', supplierName: 'Al Madina', orderDate: '2026-12-24', expectedDate: null, status: 'pending_approval', totalAmount: 29600, notes: null,
    createdByName: 'Bilal', createdAt: '2026-12-24T08:00:00Z', lines: [line('sugar', 'SUGAR')], receipts: [], ...over,
  }) as unknown as Awaited<ReturnType<typeof storeService.getPurchaseOrder>>;

let r: ReactTestRenderer.ReactTestRenderer;
const flush = () => act(async () => { await new Promise<void>((done) => setTimeout(done, 20)); });
async function open(Screen: React.ComponentType, params?: object) {
  mockParams = params;
  act(() => {
    r = ReactTestRenderer.create(<QueryClientProvider client={queryClient}><ThemeProvider><Screen /></ThemeProvider></QueryClientProvider>);
  });
  await flush();
}
const texts = () => r.root.findAllByType(Text).map((t) => [t.props.children].flat(3).filter((c) => typeof c === 'string' || typeof c === 'number').join(''));
/** The button showing `label`: its nearest pressable parent. */
async function press(label: string) {
  let node: ReactTestRenderer.ReactTestInstance | null = r.root.findAllByType(Text).find((t) => t.props.children === label) ?? null;
  while (node && typeof node.props.onPress !== 'function') node = node.parent;
  if (!node) throw new Error(`No button "${label}"`);
  await act(async () => { node!.props.onPress(); });
  await flush();
}
const type = (label: string, value: string, n = 0) =>
  act(() => r.root.findAllByType(TextInput).filter((i) => String(i.props.accessibilityLabel ?? '').startsWith(label))[n]!.props.onChangeText(value));

describe('Store purchase orders', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    queryClient.setDefaultOptions({ queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } });
    api.getMe.mockResolvedValue({ can: { receive: true, 'plan.approve': false }, businessDate: '2026-12-26' });
  });
  afterEach(() => { act(() => r.unmount()); queryClient.clear(); });

  it('offers Approve to Admin only, and Receive only once approved', async () => {
    api.getPurchaseOrder.mockResolvedValue(order());
    await open(StoreOrderDetailScreen, { orderId: 'o1' });
    expect(texts()).toEqual(expect.arrayContaining(['Al Madina', 'Waiting for Admin', 'Cancel order']));
    expect(texts()).not.toContain('Approve');
    expect(texts()).not.toContain('Receive delivery');
    act(() => r.unmount());
    queryClient.clear();

    api.getMe.mockResolvedValue({ can: { 'plan.approve': true }, businessDate: '2026-12-26' });
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    api.actOnPurchaseOrder.mockResolvedValue(order({ status: 'approved' }));
    await open(StoreOrderDetailScreen, { orderId: 'o1' });
    await press('Approve');
    expect(api.actOnPurchaseOrder).not.toHaveBeenCalled();
    api.getPurchaseOrder.mockResolvedValue(order({ status: 'approved' }));
    act(() => alert.mock.calls[0]![2]!.find((b) => b.text === 'Approve')!.onPress!());
    await flush();
    expect(api.actOnPurchaseOrder).toHaveBeenCalledWith('o1', 'approve', null);
    expect(texts()).toEqual(expect.arrayContaining(['PO-0001: approved.', 'Receive delivery', 'Mark as sent']));
    expect(texts()).not.toContain('Approve');
  });

  it('will not cancel without a reason', async () => {
    api.getPurchaseOrder.mockResolvedValue(order({ status: 'sent' }));
    api.actOnPurchaseOrder.mockResolvedValue(order({ status: 'cancelled' }));
    await open(StoreOrderDetailScreen, { orderId: 'o1' });
    await press('Cancel order');
    await press('Cancel the order');
    expect(api.actOnPurchaseOrder).not.toHaveBeenCalled();
    act(() => r.root.findAllByType(TextInput)[0]!.props.onChangeText('Too dear'));
    await press('Cancel the order');
    expect(api.actOnPurchaseOrder).toHaveBeenCalledWith('o1', 'cancel', 'Too dear');
  });

  it('receives what came, leaves out what did not, and retries with the same request id', async () => {
    api.getPurchaseOrder.mockResolvedValue(order({ status: 'sent', lines: [line('sugar', 'SUGAR', { receivedQtyBase: 100 }), line('salt', 'SALT')] }));
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await open(StoreReceiveOrderScreen, { orderId: 'o1' });
    type('Bags that came', '0', 1);
    type('Price of one', '7500', 0);
    api.receive.mockRejectedValueOnce({ status: null, message: 'timeout' });
    await press('Save delivery');
    expect(mockNav.popTo).not.toHaveBeenCalled();
    api.receive.mockResolvedValue({ id: 'r1', receiptNo: 'GRN-0009', receiptDate: '2026-12-26', totalAmount: 15000 });
    await press('Save delivery');
    const [first, second] = api.receive.mock.calls;
    expect(first![0]).toMatchObject({ poId: 'o1', receiptDate: '2026-12-26', lines: [{ itemId: 'sugar', packages: 2, overridePrice: 7500 }] });
    expect(first![0].lines).toHaveLength(1);
    expect(second).toEqual(first);
    expect(mockNav.popTo).toHaveBeenCalledWith('StoreOrderDetail', { orderId: 'o1', saved: undefined });
  });

  it('asks before saving the same delivery twice', async () => {
    api.getPurchaseOrder.mockResolvedValue(order({ status: 'sent' }));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    api.receive.mockRejectedValueOnce({ status: 409, message: 'This looks like GRN-0008.', details: { code: 'duplicate_receipt' } });
    api.receive.mockResolvedValue({ id: 'r1', receiptNo: 'GRN-0009', receiptDate: '2026-12-26', totalAmount: 29600 });
    await open(StoreReceiveOrderScreen, { orderId: 'o1' });
    await press('Save delivery');
    expect(api.receive).toHaveBeenCalledTimes(1);
    act(() => alert.mock.calls.at(-1)![2]!.find((b) => b.text === 'It is another delivery')!.onPress!());
    await flush();
    expect(api.receive.mock.calls[1]![0].confirmDuplicate).toBe(true);
  });

  it("writes an order from the supplier's usual items", async () => {
    api.listSuppliers.mockResolvedValue([{ id: 's1', name: 'Al Madina', isActive: true }] as never);
    api.listPackages.mockResolvedValue(['Bag', 'Box']);
    api.listPlanItems.mockResolvedValue([{ itemId: 'sugar', name: 'SUGAR', baseUnit: 'KG', availableQty: 40, onOrderQty: 0, supplierName: 'al madina', packageName: 'Bag', packageQty: 50, price: 7400, suggestedPackages: 3 }]);
    api.createPurchaseOrder.mockResolvedValue(order());
    await open(StoreNewOrderScreen, { supplierId: 's1' });
    await press('Send for approval');
    expect(texts()).toContain('Select an item.');
    await press('Sugar');
    await press('Send for approval');
    expect(api.createPurchaseOrder).toHaveBeenCalledWith(
      { supplierId: 's1', expectedDate: null, notes: null, lines: [{ itemId: 'sugar', packageName: 'Bag', packageQty: 50, qtyPackages: 3, expectedPrice: 7400 }] },
      expect.stringMatching(/^[0-9a-f-]{36}$/),
    );
    expect(mockNav.replace).toHaveBeenCalledWith('StoreOrderDetail', { orderId: 'o1', saved: 'PO-0001 sent to Admin for approval.' });
  });
});
