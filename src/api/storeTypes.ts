/**
 * Dry Items Store — Suppliers and Purchase orders. Copied by hand from the
 * server's `backend/src/shared/{types/store.types,schemas/store.schemas}.ts`,
 * only the parts these two pages use.
 */

export const STORE_PO_STATUSES = ['draft', 'pending_approval', 'approved', 'sent', 'partially_received', 'received', 'closed', 'cancelled'] as const;
export type StorePoStatus = (typeof STORE_PO_STATUSES)[number];

export const STORE_PO_STATUS_LABELS: Record<StorePoStatus, string> = {
  draft: 'Draft',
  pending_approval: 'Waiting for Admin',
  approved: 'Approved',
  sent: 'Sent to supplier',
  partially_received: 'Partly arrived',
  received: 'All arrived',
  closed: 'Closed',
  cancelled: 'Cancelled',
};

/** Deliveries can be received against these. */
export const STORE_PO_OPEN: readonly StorePoStatus[] = ['approved', 'sent', 'partially_received'];

export type StorePoAction = 'approve' | 'send' | 'cancel' | 'short_close';

/** GET /store/me — `can` is what this account may do; the server checks again on every call. */
export interface StoreMe {
  can: Partial<Record<'receive' | 'plan.approve', boolean>>;
  businessDate: string;
}

export interface StoreSupplier {
  id: string;
  supplierCode: string;
  name: string;
  contactPerson: string | null;
  phone: string | null;
  whatsappNumber: string | null;
  email: string | null;
  category: string | null;
  address: string | null;
  ntn: string | null;
  strn: string | null;
  paymentTerms: string | null;
  leadTimeDays: number | null;
  notes: string | null;
  isActive: boolean;
  /** From receipts and orders; missing right after a save. */
  deliveries?: number;
  totalAmount?: number;
  lastDelivery?: string | null;
  openOrders?: number;
}

export interface StoreSupplierInput {
  name: string;
  contactPerson: string | null;
  phone: string | null;
  whatsappNumber: string | null;
  email: string | null;
  category: string | null;
  address: string | null;
  ntn: string | null;
  strn: string | null;
  paymentTerms: string | null;
  leadTimeDays: number | null;
  notes: string | null;
  isActive: boolean;
}

export interface StoreSupplierPrice {
  itemId: string;
  itemName: string;
  baseUnit: string;
  packageName: string;
  packageQty: number;
  price: number;
  lastDay: string;
  previousPrice: number | null;
  previousPackageQty: number | null;
  deliveries: number;
  /** The last six prices paid, oldest first. */
  history: Array<{ day: string; price: number; packageQty: number }>;
  /** The cheapest last price any other supplier gave, per base unit. */
  otherSupplier: string | null;
  otherUnitPrice: number | null;
}

export interface StoreSupplierHistory {
  items: StoreSupplierPrice[];
  receipts: Array<{ id: string; receiptNo: string; receiptDate: string; invoiceNo: string | null; totalAmount: number; items: string | null }>;
  /** The last six months, oldest first. `month` is YYYY-MM. */
  months: Array<{ month: string; amount: number }>;
  averageDays: number | null;
}

export interface StorePoLine {
  id: string;
  lineNo: number;
  itemId: string;
  itemName: string;
  packageName: string;
  packageQty: number;
  qtyPackages: number;
  expectedPrice: number;
  receivedQtyBase: number;
  lineTotal: number;
  unit: string;
}

export interface StorePurchaseOrder {
  id: string;
  poNo: string;
  supplierId: string;
  supplierName: string;
  orderDate: string;
  expectedDate: string | null;
  status: StorePoStatus;
  notes: string | null;
  totalAmount: number;
  cancelReason: string | null;
  shortCloseReason: string | null;
  createdByName: string | null;
  createdAt: string;
  approvedByName: string | null;
  approvedAt: string | null;
  sentByName: string | null;
  sentAt: string | null;
  supplierPhone: string | null;
  supplierWhatsapp: string | null;
  supplierAddress: string | null;
  /** The approved Reorder it was made from. */
  reorderNo: string | null;
  lines: StorePoLine[];
  receipts: Array<{ id: string; receiptNo: string; receiptDate: string; totalAmount: number; receivedByName: string | null }>;
}

export interface StorePurchaseOrderPage {
  rows: StorePurchaseOrder[];
  total: number;
  counts: Partial<Record<StorePoStatus, number>>;
}

export interface StorePurchaseOrderQuery {
  status: readonly StorePoStatus[];
  limit?: number;
}

export interface StorePoInput {
  supplierId: string;
  expectedDate: string | null;
  notes: string | null;
  lines: Array<{ itemId: string; packageName: string; packageQty: number; qtyPackages: number; expectedPrice: number }>;
}

/** An item as the Reorder plan has it: what is left and the package it was last bought in. */
export interface StorePlanItem {
  itemId: string;
  name: string;
  baseUnit: string;
  availableQty: number;
  onOrderQty: number;
  supplierName: string | null;
  packageName: string;
  packageQty: number;
  price: number | null;
  suggestedPackages: number;
}

export interface StoreLookup {
  id: string;
  kind: string;
  value: string;
  isActive: boolean;
}

/** A delivery against a purchase order. The server finds the Price Control price of the package itself. */
export interface StoreReceiptInput {
  receiptDate: string;
  supplierId: string;
  supplierName: string;
  invoiceNo: string | null;
  remarks: string | null;
  poId: string;
  confirmDuplicate?: boolean;
  lines: Array<{ itemId: string; packageName: string; packageQty: number; packages: number; overridePrice: number; batchNo: string | null; expiryDate: string | null }>;
}

export interface StoreReceipt {
  id: string;
  receiptNo: string;
  receiptDate: string;
  totalAmount: number;
}
