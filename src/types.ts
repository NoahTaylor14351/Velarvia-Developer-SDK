/** Records the Velarvia data API returns. Money is always in minor units (pence for GBP). */

export type ProductStatus = "draft" | "active" | "archived";

export type Store = {
  id: string;
  name: string;
  handle: string;
  currency: string;
};

export type Product = {
  id: string;
  title: string;
  handle: string;
  description: string;
  sku: string;
  priceMinor: number;
  stock: number;
  status: ProductStatus;
  hasVariants: boolean;
  createdAt: string;
  version: number;
};

export type Variant = {
  id: string;
  productId: string;
  title: string;
  options: string[];
  sku: string;
  priceMinor: number;
  stock: number;
  status: ProductStatus;
};

export type OrderItem = {
  productId: string | null;
  variantId: string | null;
  title: string;
  sku: string;
  quantity: number;
  unitMinor: number;
  discountMinor: number;
};

export type Order = {
  id: string;
  number: number;
  currency: string;
  subtotalMinor: number;
  shippingMinor: number;
  taxMinor: number;
  discountMinor: number;
  totalMinor: number;
  customerId: string | null;
  customerEmail: string;
  customerName: string;
  country: string | null;
  fulfilment: "fulfilled" | "unfulfilled";
  trackingNumber: string | null;
  promotionCode: string | null;
  createdAt: string;
  fulfilledAt: string | null;
  items?: OrderItem[];
};

export type Customer = {
  id: string;
  email: string;
  name: string;
  notes: string;
  tags: string[];
  createdAt: string;
  version: number;
};

export type InventoryMovement = {
  id: string;
  productId: string;
  variantId: string | null;
  delta: number;
  stockAfter: number;
  reason: string;
  note: string;
  createdAt: string;
};

export type Promotion = {
  id: string;
  name: string;
  code: string | null;
  automatic: boolean;
  enabled: boolean;
  kind: "percentage" | "fixed" | "free_shipping";
  /** Basis points for percentage offers (1000 = 10%), minor units for fixed ones, 0 for free delivery. */
  value: number;
  startsAt: string | null;
  endsAt: string | null;
  maxUses: number | null;
};

export type SalesDay = { day: string; orders: number; revenueMinor: number; units: number };
export type SalesReport = { from: string; to: string; currency: string; days: SalesDay[]; totals: { orders: number; revenueMinor: number; units: number; averageOrderMinor: number | null } };

export type TrafficReport = {
  days: { day: string; sessions: number; pageViews: number; purchases: number }[];
  totals: { sessions: number; pageViews: number; purchases: number; conversionRate: number | null };
};

export type Page<T> = { items: T[]; total: number; offset: number; limit: number };

/** One product in analytics.topProducts, ranked by revenue after line discounts. */
export type TopProduct = { productId: string; title: string; sku: string; units: number; revenueMinor: number; orders: number };
export type TopProductsReport = { from: string; to: string; currency: string; items: TopProduct[] };

/** A product, or one variant of it, at or under the stock threshold. */
export type LowStockItem = { productId: string; variantId: string | null; title: string; sku: string; stock: number };

export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
export type StorageEntry = { key: string; value: JsonValue; updatedAt: string };
