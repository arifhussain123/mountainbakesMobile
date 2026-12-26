/**
 * @format
 */
const mockNavigateToRecord = jest.fn();

jest.mock('@/navigation/helpers', () => ({ navigateToRecord: (...args: unknown[]) => mockNavigateToRecord(...args) }));
jest.mock('@/navigation/routes', () => ({
  Routes: {
    SALE_DETAIL: 'SaleDetail',
    ORDER_DETAIL: 'OrderDetail',
    DISCOUNT_DETAIL: 'DiscountDetail',
    CASH_TRANSFER_DETAIL: 'CashTransferDetail',
    QUERY_DETAIL: 'QueryDetail',
    EVENT_DEMAND: 'EventDemand',
    PRODUCTION_DRAWER: 'ProductionDrawer',
    PRODUCTION_WHATSAPP_STACK: 'ProductionWhatsAppStack',
    PRODUCTION_WHATSAPP_DEMAND_DETAIL: 'ProductionWhatsAppDemandDetail',
    PRODUCTION_WHATSAPP_CONVERSATIONS: 'ProductionWhatsAppConversations',
    FINANCE_DRAWER: 'FinanceDrawer',
    FINANCE_SUPPLIER_PAYMENTS_STACK: 'FinanceSupplierPaymentsStack',
    SUPER_ADMIN_DRAWER: 'SuperAdminDrawer',
    STORE_DRAWER: 'StoreDrawer',
    STORE_ORDERS_STACK: 'StoreOrdersStack',
    STORE_ORDER_DETAIL: 'StoreOrderDetail',
  },
}));

let mockRole = 'store_user';
jest.mock('@/state/authStore', () => ({ useAuthStore: { getState: () => ({ user: { role: mockRole } }) } }));

import { NOTIFICATION_TYPES, notificationTypeConfig, openNotificationRecord } from '@/features/notifications/deepLinks';
import type { NotificationType } from '@/api';

describe('NOTIFICATION_TYPES', () => {
  it('has an entry for every NotificationType the server can send (Step 0\'s full enumeration)', () => {
    const ALL_TYPES: NotificationType[] = [
      'order_created', 'order_ready', 'order_cancelled', 'low_stock', 'new_user', 'branch_added', 'price_changed',
      'password_reset', 'production_demand', 'production_reviewed', 'production_return', 'production_order_verified',
      'production_demand_cancelled', 'branch_discount', 'branch_discount_reviewed', 'cash_transfer',
      'cash_transfer_reviewed', 'support_query', 'support_resolved', 'finance_query', 'finance_query_resolved',
      'finance_query_updated', 'finance_query_message', 'finance_query_amended', 'event_created', 'event_reminder',
      'event_demand_due', 'event_demand_submitted', 'event_demand_reviewed', 'event_production_updated', 'security_alert',
      'purchase_quotation', 'purchase_bill', 'purchase_message', 'purchase_payment', 'purchase_payment_reviewed',
      'store_demand', 'store_demand_reviewed', 'store_issue', 'store_issue_received', 'store_query', 'store_query_reply',
    ];
    for (const type of ALL_TYPES) {
      expect(NOTIFICATION_TYPES[type]).toBeDefined();
      expect(NOTIFICATION_TYPES[type].icon).toBeTruthy();
    }
  });
});

describe('openNotificationRecord', () => {
  beforeEach(() => {
    mockNavigateToRecord.mockReset();
  });

  it('routes production_reviewed (demand approved/rejected) to ORDER_DETAIL with the related id as orderId', () => {
    const opened = openNotificationRecord({ type: 'production_reviewed', relatedId: 'demand-uuid-1' });
    expect(opened).toBe(true);
    expect(mockNavigateToRecord).toHaveBeenCalledWith('OrderDetail', { orderId: 'demand-uuid-1' });
  });

  it('routes branch_discount_reviewed to DISCOUNT_DETAIL', () => {
    openNotificationRecord({ type: 'branch_discount_reviewed', relatedId: 'discount-uuid' });
    expect(mockNavigateToRecord).toHaveBeenCalledWith('DiscountDetail', { discountId: 'discount-uuid' });
  });

  it('routes cash_transfer_reviewed to CASH_TRANSFER_DETAIL', () => {
    openNotificationRecord({ type: 'cash_transfer_reviewed', relatedId: 'ct-uuid' });
    expect(mockNavigateToRecord).toHaveBeenCalledWith('CashTransferDetail', { transferId: 'ct-uuid' });
  });

  it('routes support_resolved (Help Desk reply) to QUERY_DETAIL', () => {
    openNotificationRecord({ type: 'support_resolved', relatedId: 'ticket-uuid' });
    expect(mockNavigateToRecord).toHaveBeenCalledWith('QueryDetail', { ticketId: 'ticket-uuid' });
  });

  it('routes event_demand_due (demand due soon) to EVENT_DEMAND', () => {
    openNotificationRecord({ type: 'event_demand_due', relatedId: 'event-uuid' });
    expect(mockNavigateToRecord).toHaveBeenCalledWith('EventDemand', { eventId: 'event-uuid' });
  });

  it('returns false and does not navigate for a type with no deep link (e.g. security_alert)', () => {
    const opened = openNotificationRecord({ type: 'security_alert', relatedId: 'some-id' });
    expect(opened).toBe(false);
    expect(mockNavigateToRecord).not.toHaveBeenCalled();
  });

  it('returns false when relatedId is missing, even for an otherwise-linkable type', () => {
    const opened = openNotificationRecord({ type: 'cash_transfer_reviewed', relatedId: null });
    expect(opened).toBe(false);
    expect(mockNavigateToRecord).not.toHaveBeenCalled();
  });

  it('returns false for a Finance-only type this app has no detail screen for', () => {
    const opened = openNotificationRecord({ type: 'finance_query_resolved', relatedId: 'finance-ticket-uuid' });
    expect(opened).toBe(false);
  });

  it.each(['purchase_quotation', 'purchase_bill', 'purchase_payment_reviewed'] as const)('routes %s to the WhatsApp Purchasing demand, with the list beneath it', (type) => {
    expect(openNotificationRecord({ type, relatedId: 'demand-uuid' })).toBe(true);
    expect(mockNavigateToRecord).toHaveBeenCalledWith('ProductionDrawer', {
      screen: 'ProductionWhatsAppStack',
      params: { screen: 'ProductionWhatsAppDemandDetail', params: { demandId: 'demand-uuid' }, initial: false },
    });
  });

  it('routes purchase_message to Conversations (its relatedId may be a message, not a demand)', () => {
    expect(openNotificationRecord({ type: 'purchase_message', relatedId: 'message-or-demand' })).toBe(true);
    expect(mockNavigateToRecord).toHaveBeenCalledWith('ProductionDrawer', {
      screen: 'ProductionWhatsAppStack',
      params: { screen: 'ProductionWhatsAppConversations', initial: false },
    });
  });

  it("routes purchase_payment to Finance's Supplier Payments queue", () => {
    expect(openNotificationRecord({ type: 'purchase_payment', relatedId: 'payment-uuid' })).toBe(true);
    expect(mockNavigateToRecord).toHaveBeenCalledWith('FinanceDrawer', { screen: 'FinanceSupplierPaymentsStack' });
  });

  it.each([['super_admin', 'SuperAdminDrawer'], ['store_user', 'StoreDrawer']])("opens a Store purchase order in %s's own drawer, with the list beneath it", (role, drawer) => {
    mockRole = role;
    expect(openNotificationRecord({ type: 'store_purchase_order', relatedId: 'po-uuid' })).toBe(true);
    expect(mockNavigateToRecord).toHaveBeenCalledWith(drawer, {
      screen: 'StoreOrdersStack',
      params: { screen: 'StoreOrderDetail', params: { orderId: 'po-uuid' }, initial: false },
    });
  });

  it('falls back to a plain bell with no deep link for a type this build does not know (never crashes)', () => {
    const unknown = 'some_future_type' as NotificationType;
    expect(notificationTypeConfig(unknown)).toEqual({ icon: 'bell', openRecord: null });
    expect(openNotificationRecord({ type: unknown, relatedId: 'x' })).toBe(false);
  });
});
