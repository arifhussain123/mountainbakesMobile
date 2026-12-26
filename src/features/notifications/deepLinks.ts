// Direct file imports, not the `@/navigation` barrel — that barrel also
// exports `RootNavigator`, which pulls in every feature screen (including
// this one's own notification screens, and the API layer's SQLite offline
// queue). Jest can't transform that native module, so going through the full
// barrel here broke every test importing this file — same fix as
// `support/referenceTypes.ts` needed for the identical reason.
import { navigateToRecord } from '@/navigation/helpers';
import { Routes } from '@/navigation/routes';
import type { IconName } from '@/shared/ui';
import type { AppNotification, NotificationType } from '@/api';
import { useAuthStore } from '@/state/authStore';

export interface NotificationTypeConfig {
  icon: IconName;
  /** `null` when this type has nothing sensible to deep-link to in the branch app (e.g. Finance-only types, or types this app has no detail screen for) — the caller falls back to a plain alert/detail view. */
  openRecord: ((relatedId: string) => void) | null;
}

/**
 * One entry per `NotificationType` the server can create (Step 0's own
 * enumeration, from `notify()`'s call sites) — not just the ones this app's
 * role typically receives, so a type this role doesn't normally see still
 * renders and routes sensibly if the server ever sends one.
 *
 * `relatedId` is always the record's own DB id (never the human reference
 * number) — confirmed against each route's own detail screen, which all key
 * off the DB id the same way Help Desk's `SupportReference.entityId` does.
 */
/** A WhatsApp Purchasing demand, from anywhere: Production drawer → its stack → the demand, with the list beneath it. */
const openPurchaseDemand = (demandId: string) =>
  navigateToRecord(Routes.PRODUCTION_DRAWER, {
    screen: Routes.PRODUCTION_WHATSAPP_STACK,
    params: { screen: Routes.PRODUCTION_WHATSAPP_DEMAND_DETAIL, params: { demandId }, initial: false },
  });

/** A Store purchase order: Admin (asked to approve it) and the Store keeper (told the answer) have it in different drawers. */
const openStoreOrder = (orderId: string) =>
  navigateToRecord(useAuthStore.getState().user?.role === 'super_admin' ? Routes.SUPER_ADMIN_DRAWER : Routes.STORE_DRAWER, {
    screen: Routes.STORE_ORDERS_STACK,
    params: { screen: Routes.STORE_ORDER_DETAIL, params: { orderId }, initial: false },
  });

export const NOTIFICATION_TYPES: Record<NotificationType, NotificationTypeConfig> = {
  order_created: { icon: 'sales', openRecord: (id) => navigateToRecord(Routes.SALE_DETAIL, { orderId: id }) },
  order_ready: { icon: 'sales', openRecord: (id) => navigateToRecord(Routes.SALE_DETAIL, { orderId: id }) },
  order_cancelled: { icon: 'sales', openRecord: (id) => navigateToRecord(Routes.SALE_DETAIL, { orderId: id }) },
  low_stock: { icon: 'stock', openRecord: null },
  new_user: { icon: 'user', openRecord: null },
  branch_added: { icon: 'building', openRecord: null },
  price_changed: { icon: 'receipt', openRecord: null },
  password_reset: { icon: 'lock', openRecord: null },
  production_demand: { icon: 'orders', openRecord: (id) => navigateToRecord(Routes.ORDER_DETAIL, { orderId: id }) },
  production_reviewed: { icon: 'orders', openRecord: (id) => navigateToRecord(Routes.ORDER_DETAIL, { orderId: id }) },
  production_return: { icon: 'rotate-ccw', openRecord: null },
  production_order_verified: { icon: 'orders', openRecord: (id) => navigateToRecord(Routes.ORDER_DETAIL, { orderId: id }) },
  production_demand_cancelled: { icon: 'orders', openRecord: (id) => navigateToRecord(Routes.ORDER_DETAIL, { orderId: id }) },
  branch_discount: { icon: 'percent', openRecord: (id) => navigateToRecord(Routes.DISCOUNT_DETAIL, { discountId: id }) },
  branch_discount_reviewed: { icon: 'percent', openRecord: (id) => navigateToRecord(Routes.DISCOUNT_DETAIL, { discountId: id }) },
  cash_transfer: { icon: 'transfer', openRecord: (id) => navigateToRecord(Routes.CASH_TRANSFER_DETAIL, { transferId: id }) },
  cash_transfer_reviewed: { icon: 'transfer', openRecord: (id) => navigateToRecord(Routes.CASH_TRANSFER_DETAIL, { transferId: id }) },
  support_query: { icon: 'headset', openRecord: (id) => navigateToRecord(Routes.QUERY_DETAIL, { ticketId: id }) },
  support_resolved: { icon: 'headset', openRecord: (id) => navigateToRecord(Routes.QUERY_DETAIL, { ticketId: id }) },
  // Finance Help Desk — a separate queue/role this app's branch_manager
  // screens have no detail route for (that's the Finance app shell's own
  // FinanceTicketDetailScreen, a different navigator entirely).
  finance_query: { icon: 'headset', openRecord: null },
  finance_query_resolved: { icon: 'headset', openRecord: null },
  finance_query_updated: { icon: 'headset', openRecord: null },
  finance_query_message: { icon: 'headset', openRecord: null },
  finance_query_amended: { icon: 'headset', openRecord: null },
  event_created: { icon: 'calendar', openRecord: (id) => navigateToRecord(Routes.EVENT_DEMAND, { eventId: id }) },
  event_reminder: { icon: 'calendar', openRecord: (id) => navigateToRecord(Routes.EVENT_DEMAND, { eventId: id }) },
  event_demand_due: { icon: 'calendar', openRecord: (id) => navigateToRecord(Routes.EVENT_DEMAND, { eventId: id }) },
  event_demand_submitted: { icon: 'calendar', openRecord: (id) => navigateToRecord(Routes.EVENT_DEMAND, { eventId: id }) },
  event_demand_reviewed: { icon: 'calendar', openRecord: (id) => navigateToRecord(Routes.EVENT_DEMAND, { eventId: id }) },
  event_production_updated: { icon: 'calendar', openRecord: null },
  security_alert: { icon: 'warning', openRecord: null },
  // WhatsApp Purchasing — Production's quotation/bill/review alerts open the demand.
  purchase_quotation: { icon: 'message-circle', openRecord: openPurchaseDemand },
  purchase_bill: { icon: 'receipt', openRecord: openPurchaseDemand },
  purchase_payment_reviewed: { icon: 'wallet', openRecord: openPurchaseDemand },
  // relatedId is the demand when the message was matched, else the message
  // itself — Conversations covers both (its Unmatched queue holds the latter).
  purchase_message: {
    icon: 'message-circle',
    openRecord: () =>
      navigateToRecord(Routes.PRODUCTION_DRAWER, {
        screen: Routes.PRODUCTION_WHATSAPP_STACK,
        params: { screen: Routes.PRODUCTION_WHATSAPP_CONVERSATIONS, initial: false },
      }),
  },
  // Finance's queue: a payment or credit to approve.
  purchase_payment: {
    icon: 'wallet',
    openRecord: () => navigateToRecord(Routes.FINANCE_DRAWER, { screen: Routes.FINANCE_SUPPLIER_PAYMENTS_STACK }),
  },
  // Dry Items Store: a purchase order opens; the rest of the Store is on the website.
  store_purchase_order: { icon: 'file-list', openRecord: openStoreOrder },
  store_demand: { icon: 'stock', openRecord: null },
  store_demand_reviewed: { icon: 'stock', openRecord: null },
  store_issue: { icon: 'stock', openRecord: null },
  store_issue_received: { icon: 'stock', openRecord: null },
  store_query: { icon: 'headset', openRecord: null },
  store_query_reply: { icon: 'headset', openRecord: null },
};

/** Used for any type the server sends that this build doesn't know yet — a new server-side type must never crash the feed. */
const UNKNOWN_TYPE_CONFIG: NotificationTypeConfig = { icon: 'bell', openRecord: null };

/** The type's icon/deep link, or a plain bell with no deep link for a type this build doesn't know. */
export function notificationTypeConfig(type: string): NotificationTypeConfig {
  return (NOTIFICATION_TYPES as Record<string, NotificationTypeConfig | undefined>)[type] ?? UNKNOWN_TYPE_CONFIG;
}

/** Opens the right screen for a notification, or returns `false` when this type has no deep link (`relatedId` missing or the type has none) — the caller falls back to a plain alert-style detail view. */
export function openNotificationRecord(notification: Pick<AppNotification, 'type' | 'relatedId'>): boolean {
  const config = notificationTypeConfig(notification.type);
  if (!config.openRecord || !notification.relatedId) return false;
  config.openRecord(notification.relatedId);
  return true;
}
