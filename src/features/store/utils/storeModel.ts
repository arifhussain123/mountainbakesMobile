import {
  STORE_PO_OPEN,
  STORE_PO_STATUS_LABELS,
  type StorePlanItem,
  type StorePoInput,
  type StorePoLine,
  type StorePoStatus,
  type StorePurchaseOrder,
  type StoreReceiptInput,
  type StoreSupplier,
  type StoreSupplierInput,
  type StoreSupplierPrice,
} from '@/api/storeTypes';
import type { PillKind } from '@/shared/ui';
import { formatCurrency, formatDisplayDate } from '@/shared/utils/formatters';

/** The rules and wording behind Suppliers and Purchase orders — the web Store pages' own (`frontend/src/components/store`). */

// ── Wording ─────────────────────────────────────────────────────────────────

/** Up to 3 decimals, grouped. */
export const num = (n: number | null | undefined): string => (Math.round(Number(n ?? 0) * 1000) / 1000).toLocaleString('en-US', { maximumFractionDigits: 3 });
export const qty = (n: number | null | undefined, unit: string): string => `${num(n)} ${unit}`.trim();
export const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Fixes "EGG" / "oil" for display only; a word that is already mixed-case is left alone. */
export const titleCase = (s: string): string =>
  s.replace(/\S+/g, (w) => (/[a-z]/.test(w) && /[A-Z]/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()));

/** "Bag", "Bags", "Boxes" */
export const packName = (n: number, name: string): string => (n === 1 ? name : /(s|x|ch|sh)$/i.test(name) ? `${name}es` : `${name}s`);

/** "3 Bags of 40 KG" */
export const packs = (n: number, name: string, holds: number, unit: string): string => `${num(n)} ${packName(n, name)} of ${qty(holds, unit)}`;

/** A date or a timestamp. */
export const day = (d: string | null | undefined): string => (d ? formatDisplayDate(d.slice(0, 10)) : '');

/** The status inside a sentence. */
export const statusText = (s: StorePoStatus): string => STORE_PO_STATUS_LABELS[s].toLowerCase().replace('admin', 'Admin');

export const STATUS_KIND: Record<StorePoStatus, PillKind> = {
  draft: 'neutral',
  pending_approval: 'warn',
  approved: 'brand',
  sent: 'brand',
  partially_received: 'warn',
  received: 'ok',
  closed: 'neutral',
  cancelled: 'bad',
};

// ── Suppliers ───────────────────────────────────────────────────────────────

/** Active or inactive ones matching the search, the most bought from first. */
export function filterSuppliers(all: readonly StoreSupplier[], active: boolean, search: string): StoreSupplier[] {
  const term = search.trim().toLowerCase();
  return all
    .filter((s) => s.isActive === active && [s.name, s.phone, s.whatsappNumber, s.contactPerson, s.supplierCode].some((v) => v?.toLowerCase().includes(term)))
    .sort((a, b) => (b.totalAmount ?? 0) - (a.totalAmount ?? 0) || a.name.localeCompare(b.name));
}

/** Price of one unit against the delivery before, in percent. Null: nothing to compare. */
export function priceChange(p: Pick<StoreSupplierPrice, 'price' | 'packageQty' | 'previousPrice' | 'previousPackageQty'>): number | null {
  const holds = p.previousPackageQty ?? p.packageQty;
  if (!p.previousPrice || !(holds > 0) || !(p.price > 0) || !(p.packageQty > 0)) return null;
  return Math.round((p.price / p.packageQty / (p.previousPrice / holds) - 1) * 1000) / 10 || 0;
}

/** What the cheaper supplier asked for this same package, or null when nobody was cheaper. */
export function cheaperElsewhere(p: StoreSupplierPrice): number | null {
  if (p.otherUnitPrice === null) return null;
  const other = p.otherUnitPrice * p.packageQty;
  return other < p.price ? other : null;
}

export const SUPPLIER_TEXT = ['name', 'contactPerson', 'phone', 'whatsappNumber', 'email', 'address', 'category', 'paymentTerms', 'ntn', 'strn', 'notes'] as const;
export type SupplierTextKey = (typeof SUPPLIER_TEXT)[number];
export type SupplierForm = Record<SupplierTextKey, string> & { days: string; active: boolean };

export function supplierForm(s: StoreSupplier | null): SupplierForm {
  const text = Object.fromEntries(SUPPLIER_TEXT.map((k) => [k, s?.[k] ?? ''])) as Record<SupplierTextKey, string>;
  return { ...text, days: s?.leadTimeDays == null ? '' : String(s.leadTimeDays), active: s?.isActive ?? true };
}

const whatsapp = (v: string) => v.replace(/[\s-]/g, '');

export function supplierErrors(f: SupplierForm): Partial<Record<SupplierTextKey | 'days', string>> {
  const e: Partial<Record<SupplierTextKey | 'days', string>> = {};
  if (!f.name.trim()) e.name = 'Enter the supplier name';
  const wa = whatsapp(f.whatsappNumber);
  if (wa && !/^\+[1-9][0-9]{7,14}$/.test(wa)) e.whatsappNumber = 'Use international format, e.g. +923001234567';
  if (f.days && Number(f.days) > 3650) e.days = 'Enter 3650 days or fewer';
  return e;
}

export function supplierInput(f: SupplierForm): StoreSupplierInput {
  const text = Object.fromEntries(SUPPLIER_TEXT.map((k) => [k, f[k].trim() || null])) as Record<SupplierTextKey, string | null>;
  return { ...text, name: f.name.trim(), whatsappNumber: whatsapp(f.whatsappNumber) || null, leadTimeDays: f.days === '' ? null : Number(f.days), isActive: f.active };
}

// ── Purchase orders ─────────────────────────────────────────────────────────

export type OrderTab = 'open' | 'done' | 'cancelled' | 'all';
export const ORDER_TABS: ReadonlyArray<{ value: OrderTab; label: string; statuses: StorePoStatus[] }> = [
  { value: 'open', label: 'Open', statuses: ['draft', 'pending_approval', 'approved', 'sent', 'partially_received'] },
  { value: 'done', label: 'Finished', statuses: ['received', 'closed'] },
  { value: 'cancelled', label: 'Cancelled', statuses: ['cancelled'] },
  { value: 'all', label: 'All', statuses: ['draft', 'pending_approval', 'approved', 'sent', 'partially_received', 'received', 'closed', 'cancelled'] },
];

/** Still to come, in the item's own unit. */
export const missingOf = (l: Pick<StorePoLine, 'qtyPackages' | 'packageQty' | 'receivedQtyBase'>): number =>
  Math.max(0, Math.round((l.qtyPackages * l.packageQty - l.receivedQtyBase) * 1000) / 1000);

export function arrivedPercent(o: Pick<StorePurchaseOrder, 'lines'>): number {
  const all = o.lines.reduce((a, l) => a + l.qtyPackages * l.packageQty, 0);
  return all ? Math.floor((1 - o.lines.reduce((a, l) => a + missingOf(l), 0) / all) * 100) : 0;
}

export const isOpen = (o: Pick<StorePurchaseOrder, 'status'>): boolean => STORE_PO_OPEN.includes(o.status);
export const isWaiting = (o: Pick<StorePurchaseOrder, 'status'>): boolean => o.status === 'pending_approval' || o.status === 'draft';
export const isLate = (o: Pick<StorePurchaseOrder, 'status' | 'expectedDate'>, today: string): boolean => isOpen(o) && !!o.expectedDate && o.expectedDate < today;

/** An order whose items have no price has no total to show. */
export const orderTotal = (o: Pick<StorePurchaseOrder, 'totalAmount'>): string => (o.totalAmount > 0 ? formatCurrency(o.totalAmount) : 'No price yet');

/** Base units that may be fractional: the server's rule. */
const allowsFraction = (unit: string): boolean => ['kg', 'litre', 'liter'].includes(unit.trim().toLowerCase());

export interface OrderLineDraft {
  key: string;
  itemId: string;
  packageName: string;
  holds: string;
  count: string;
  price: string;
}

let seq = 0;
export const blankLine = (): OrderLineDraft => ({ key: `l${++seq}`, itemId: '', packageName: '', holds: '', count: '1', price: '' });
/** An item in the package and at the price it was last bought, as many as the Reorder plan suggests. */
export const lineFor = (p: StorePlanItem, key = `l${++seq}`): OrderLineDraft => ({
  key,
  itemId: p.itemId,
  packageName: p.packageName,
  holds: String(p.packageQty),
  count: String(Math.max(1, p.suggestedPackages)),
  price: p.price ? String(p.price) : '',
});

export function orderLineError(l: OrderLineDraft, all: readonly OrderLineDraft[], item: StorePlanItem | undefined): string | null {
  if (!item) return 'Select an item.';
  if (!l.packageName) return 'Select the package.';
  if (!(Number(l.holds) > 0)) return `Enter how much one ${l.packageName} holds.`;
  if (!allowsFraction(item.baseUnit) && !Number.isInteger(Number(l.holds))) return `Whole ${item.baseUnit.toLowerCase()} only.`;
  if (!(Number(l.count) >= 1)) return 'Enter how many.';
  if (all.some((x) => x.key !== l.key && x.itemId === l.itemId)) return `${titleCase(item.name)} is here twice.`;
  return null;
}

export const draftTotal = (lines: readonly OrderLineDraft[]): number => lines.reduce((a, l) => a + Number(l.count || 0) * Number(l.price || 0), 0);

export function orderInput(supplierId: string, expectedDate: string, notes: string, lines: readonly OrderLineDraft[]): StorePoInput {
  return {
    supplierId,
    expectedDate: expectedDate || null,
    notes: notes.trim() || null,
    lines: lines.map((l) => ({ itemId: l.itemId, packageName: l.packageName, packageQty: Number(l.holds), qtyPackages: Number(l.count), expectedPrice: Number(l.price || 0) })),
  };
}

// ── Receiving against an order ──────────────────────────────────────────────

export interface ReceiveLineDraft {
  itemId: string;
  name: string;
  packageName: string;
  packageQty: number;
  unit: string;
  missing: number;
  /** Packages that came. Empty or 0: did not come. */
  count: string;
  price: string;
  batch: string;
  expiry: string;
}

/** What is still missing, at the order's prices; the bill decides. */
export const receiveLines = (o: Pick<StorePurchaseOrder, 'lines'>): ReceiveLineDraft[] =>
  o.lines
    .filter((l) => missingOf(l) > 0)
    .map((l) => ({
      itemId: l.itemId,
      name: titleCase(l.itemName),
      packageName: l.packageName,
      packageQty: l.packageQty,
      unit: l.unit,
      missing: missingOf(l),
      count: String(Math.ceil(missingOf(l) / l.packageQty)),
      price: l.expectedPrice > 0 ? String(l.expectedPrice) : '',
      batch: '',
      expiry: '',
    }));

export const came = (l: Pick<ReceiveLineDraft, 'count'>): boolean => Number(l.count) >= 1;

export function receiveLineError(l: ReceiveLineDraft, date: string): string | null {
  if (!came(l)) return null;
  if (!(Number(l.price) > 0)) return `Enter the price paid for one ${l.packageName}.`;
  if (l.expiry && l.expiry <= date) return 'The expiry date must be after the receiving date.';
  return null;
}

export const receiveTotal = (lines: readonly ReceiveLineDraft[]): number => lines.filter(came).reduce((a, l) => a + Number(l.count) * Number(l.price || 0), 0);

export function receiptInput(
  o: Pick<StorePurchaseOrder, 'id' | 'supplierId' | 'supplierName'>,
  f: { date: string; billNo: string; remarks: string },
  lines: readonly ReceiveLineDraft[],
  confirmDuplicate = false,
): StoreReceiptInput {
  return {
    receiptDate: f.date,
    supplierId: o.supplierId,
    supplierName: o.supplierName,
    invoiceNo: f.billNo.trim() || null,
    remarks: f.remarks.trim() || null,
    poId: o.id,
    ...(confirmDuplicate ? { confirmDuplicate: true } : {}),
    lines: lines.filter(came).map((l) => ({
      itemId: l.itemId,
      packageName: l.packageName,
      packageQty: l.packageQty,
      packages: Number(l.count),
      overridePrice: Number(l.price),
      batchNo: l.batch.trim() || null,
      expiryDate: l.expiry || null,
    })),
  };
}

/** The server refuses a second receipt with the same supplier, date and items until it is confirmed. */
export function isDuplicateReceipt(error: unknown): boolean {
  const e = error as { status?: number; details?: { code?: string } } | null;
  return e?.status === 409 && e.details?.code === 'duplicate_receipt';
}

// ── Typing ──────────────────────────────────────────────────────────────────

/** Digits with at most `places` decimals, or what was there before. */
export const decimal = (next: string, before: string, places: number): string => (new RegExp(`^\\d*\\.?\\d{0,${places}}$`).test(next) ? next : before);
export const digits = (next: string, max: number): string => next.replace(/\D/g, '').slice(0, max);

/** The server wants a UUID here, and Hermes has no `crypto.randomUUID`. */
export const newRequestId = (): string => 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));
