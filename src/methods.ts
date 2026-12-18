import { z } from "zod";
import type { Scope } from "./scopes";
import type {
  Customer, InventoryMovement, JsonValue, LowStockItem, Order, Page, Product, Promotion,
  SalesReport, StorageEntry, Store, TopProductsReport, TrafficReport, Variant,
} from "./types";

/**
 * The Velarvia data API. This registry is the single source of truth: the
 * client, the host that executes calls, the sandbox and the API reference in
 * the developer documentation are all generated from it.
 */

const uuid = z.uuid();
const limit = z.number().int().min(1).max(100).default(50);
const offset = z.number().int().min(0).max(100000).default(0);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2026-12-01.");
const storageKey = z.string().min(1).max(120).regex(/^[A-Za-z0-9:._/-]+$/, "Use letters, numbers and : . _ / -");
const tag = z.string().trim().min(1).max(40);

function method<P extends z.ZodType, R>(definition: {
  scope: Scope;
  summary: string;
  params: P;
  writes?: boolean;
  example: { params: z.input<P>; result: R };
}) {
  return { ...definition, writes: definition.writes ?? false } as typeof definition & { writes: boolean; result?: R };
}

const product: Product = { id: "0d6f3a52-8c1e-4b7a-9d2f-5e8a1c3b7f40", title: "Linen apron", handle: "linen-apron", description: "Stonewashed linen.", sku: "APR-01", priceMinor: 2800, stock: 14, status: "active", hasVariants: false, createdAt: "2026-11-02T10:00:00Z", version: 3 };
const order: Order = { id: "8a1c2e47-5b3d-4f6a-8e9c-1d2b3a4c5e6f", number: 1042, currency: "GBP", subtotalMinor: 5600, shippingMinor: 395, taxMinor: 0, discountMinor: 0, totalMinor: 5995, customerId: "c41e9b0d-2a7f-4c3e-b1d8-6f5a4e3d2c1b", customerEmail: "sam@example.com", customerName: "Sam Patel", country: "GB", fulfilment: "unfulfilled", trackingNumber: null, promotionCode: null, createdAt: "2026-12-01T09:12:00Z", fulfilledAt: null };
const customer: Customer = { id: "c41e9b0d-2a7f-4c3e-b1d8-6f5a4e3d2c1b", email: "sam@example.com", name: "Sam Patel", notes: "", tags: ["wholesale"], createdAt: "2026-10-12T08:00:00Z", version: 2 };

export const methods = {
  "store.get": method({
    scope: "read_store",
    summary: "The store the app is running in.",
    params: z.object({}).strict(),
    example: { params: {}, result: { id: "5b2e7c81-9d4a-4e2b-a6f3-0c8d7e6f5a4b", name: "Hollow Oak", handle: "hollow-oak", currency: "GBP" } satisfies Store as Store },
  }),
  "products.list": method({
    scope: "read_products",
    summary: "Products, newest first. Filter by text in the title or SKU, and by status.",
    params: z.object({ search: z.string().max(100).optional(), status: z.enum(["draft", "active", "archived"]).optional(), limit, offset }).strict(),
    example: { params: { status: "active", limit: 20 }, result: { items: [product], total: 1, offset: 0, limit: 20 } satisfies Page<Product> as Page<Product> },
  }),
  "products.get": method({
    scope: "read_products",
    summary: "One product with its variants.",
    params: z.object({ id: uuid }).strict(),
    example: { params: { id: "0d6f3a52-8c1e-4b7a-9d2f-5e8a1c3b7f40" }, result: { ...product, variants: [] as Variant[] } },
  }),
  "products.update": method({
    scope: "write_products",
    writes: true,
    summary: "Change a product. Pass the version you read; a changed product is refused so edits are never lost.",
    params: z.object({
      id: uuid,
      version: z.number().int().positive(),
      patch: z.object({
        title: z.string().trim().min(1).max(160).optional(),
        description: z.string().max(20000).optional(),
        priceMinor: z.number().int().min(0).max(100_000_000).optional(),
        status: z.enum(["draft", "active", "archived"]).optional(),
      }).strict().refine((patch) => Object.keys(patch).length > 0, "Change at least one field."),
    }).strict(),
    example: { params: { id: "0d6f3a52-8c1e-4b7a-9d2f-5e8a1c3b7f40", version: 3, patch: { priceMinor: 3000 } }, result: { ...product, priceMinor: 3000, version: 4 } },
  }),
  "variants.list": method({
    scope: "read_products",
    summary: "Variants of one product, or of every product when productId is left out.",
    params: z.object({ productId: uuid.optional(), limit, offset }).strict(),
    example: { params: { productId: "0d6f3a52-8c1e-4b7a-9d2f-5e8a1c3b7f40" }, result: { items: [] as Variant[], total: 0, offset: 0, limit: 50 } satisfies Page<Variant> as Page<Variant> },
  }),
  "orders.list": method({
    scope: "read_orders",
    summary: "Orders, newest first. Filter by date (inclusive, UTC) and fulfilment.",
    params: z.object({ since: day.optional(), until: day.optional(), fulfilment: z.enum(["fulfilled", "unfulfilled"]).optional(), includeItems: z.boolean().default(false), limit, offset }).strict(),
    example: { params: { since: "2026-12-01", fulfilment: "unfulfilled" }, result: { items: [order], total: 1, offset: 0, limit: 50 } satisfies Page<Order> as Page<Order> },
  }),
  "orders.get": method({
    scope: "read_orders",
    summary: "One order with its line items.",
    params: z.object({ id: uuid }).strict(),
    example: { params: { id: "8a1c2e47-5b3d-4f6a-8e9c-1d2b3a4c5e6f" }, result: { ...order, items: [{ productId: "0d6f3a52-8c1e-4b7a-9d2f-5e8a1c3b7f40", variantId: null, title: "Linen apron", sku: "APR-01", quantity: 2, unitMinor: 2800, discountMinor: 0 }] } },
  }),
  "customers.list": method({
    scope: "read_customers",
    summary: "Customers, newest first. Search matches name or email.",
    params: z.object({ search: z.string().max(100).optional(), tag: tag.optional(), limit, offset }).strict(),
    example: { params: { tag: "wholesale" }, result: { items: [customer], total: 1, offset: 0, limit: 50 } satisfies Page<Customer> as Page<Customer> },
  }),
  "customers.get": method({
    scope: "read_customers",
    summary: "One customer, with tags, notes and the version to pass to customers.update.",
    params: z.object({ id: uuid }).strict(),
    example: { params: { id: "c41e9b0d-2a7f-4c3e-b1d8-6f5a4e3d2c1b" }, result: customer },
  }),
  "customers.update": method({
    scope: "write_customers",
    writes: true,
    summary: "Replace a customer's tags or notes. Pass the version you read.",
    params: z.object({ id: uuid, version: z.number().int().positive(), tags: z.array(tag).max(30).optional(), notes: z.string().max(4000).optional() }).strict(),
    example: { params: { id: "c41e9b0d-2a7f-4c3e-b1d8-6f5a4e3d2c1b", version: 2, tags: ["wholesale", "vip"] }, result: { ...customer, tags: ["wholesale", "vip"], version: 3 } },
  }),
  "inventory.movements": method({
    scope: "read_inventory",
    summary: "Recorded stock changes, newest first.",
    params: z.object({ productId: uuid.optional(), since: day.optional(), limit, offset }).strict(),
    example: { params: { productId: "0d6f3a52-8c1e-4b7a-9d2f-5e8a1c3b7f40" }, result: { items: [] as InventoryMovement[], total: 0, offset: 0, limit: 50 } satisfies Page<InventoryMovement> as Page<InventoryMovement> },
  }),
  "inventory.lowStock": method({
    scope: "read_inventory",
    summary: "Active products and variants with stock at or under a threshold (default 5), lowest first.",
    params: z.object({ threshold: z.number().int().min(0).max(100000).default(5), limit, offset }).strict(),
    example: { params: { threshold: 3 }, result: { items: [{ productId: "0d6f3a52-8c1e-4b7a-9d2f-5e8a1c3b7f40", variantId: null, title: "Linen apron", sku: "APR-01", stock: 2 }], total: 1, offset: 0, limit: 50, threshold: 3 } as Page<LowStockItem> & { threshold: number } },
  }),
  "promotions.list": method({
    scope: "read_promotions",
    summary: "Discount codes and automatic offers.",
    params: z.object({}).strict(),
    example: { params: {}, result: [] as Promotion[] },
  }),
  "analytics.sales": method({
    scope: "read_analytics",
    summary: "Paid orders, revenue and units by day for up to 366 days.",
    params: z.object({ from: day, to: day }).strict().refine(({ from, to }) => from <= to && Date.parse(to) - Date.parse(from) <= 366 * 86400000, "Choose a period of up to 366 days."),
    example: { params: { from: "2026-11-01", to: "2026-11-30" }, result: { from: "2026-11-01", to: "2026-11-30", currency: "GBP", days: [], totals: { orders: 0, revenueMinor: 0, units: 0, averageOrderMinor: null } } satisfies SalesReport as SalesReport },
  }),
  "analytics.traffic": method({
    scope: "read_analytics",
    summary: "Storefront visits by day for the last 7, 30 or 90 days.",
    params: z.object({ days: z.union([z.literal(7), z.literal(30), z.literal(90)]).default(30) }).strict(),
    example: { params: { days: 30 }, result: { days: [], totals: { sessions: 0, pageViews: 0, purchases: 0, conversionRate: null } } satisfies TrafficReport as TrafficReport },
  }),
  "analytics.topProducts": method({
    scope: "read_analytics",
    summary: "Best-selling products for a period of up to 366 days, by revenue after line discounts.",
    params: z.object({ from: day, to: day, limit: z.number().int().min(1).max(50).default(10) }).strict().refine(({ from, to }) => from <= to && Date.parse(to) - Date.parse(from) <= 366 * 86400000, "Choose a period of up to 366 days."),
    example: { params: { from: "2026-11-01", to: "2026-11-30", limit: 5 }, result: { from: "2026-11-01", to: "2026-11-30", currency: "GBP", items: [{ productId: "0d6f3a52-8c1e-4b7a-9d2f-5e8a1c3b7f40", title: "Linen apron", sku: "APR-01", units: 18, revenueMinor: 50400, orders: 15 }] } satisfies TopProductsReport as TopProductsReport },
  }),
  "storage.get": method({
    scope: "app_storage",
    summary: "Read one of the app's records. Returns null when the key has never been set.",
    params: z.object({ key: storageKey }).strict(),
    example: { params: { key: "watchlist" }, result: { key: "watchlist", value: ["0d6f3a52-8c1e-4b7a-9d2f-5e8a1c3b7f40"], updatedAt: "2026-12-01T09:00:00Z" } as StorageEntry | null },
  }),
  "storage.set": method({
    scope: "app_storage",
    writes: true,
    summary: "Create or replace one record (JSON, up to 256 KB). An app keeps up to 2,000 records per store.",
    params: z.object({ key: storageKey, value: z.json() }).strict(),
    example: { params: { key: "watchlist", value: ["0d6f3a52-8c1e-4b7a-9d2f-5e8a1c3b7f40"] }, result: { key: "watchlist", value: ["0d6f3a52-8c1e-4b7a-9d2f-5e8a1c3b7f40"], updatedAt: "2026-12-01T09:00:00Z" } as StorageEntry },
  }),
  "storage.delete": method({
    scope: "app_storage",
    writes: true,
    summary: "Delete one record. Deleting a missing key is not an error.",
    params: z.object({ key: storageKey }).strict(),
    example: { params: { key: "watchlist" }, result: { deleted: true } },
  }),
  "storage.list": method({
    scope: "app_storage",
    summary: "The app's records, optionally only keys starting with a prefix, in key order.",
    params: z.object({ prefix: z.string().max(120).regex(/^[A-Za-z0-9:._/-]*$/).optional(), limit: z.number().int().min(1).max(500).default(100), offset }).strict(),
    example: { params: { prefix: "run:" }, result: { items: [] as StorageEntry[], total: 0, offset: 0, limit: 100 } satisfies Page<StorageEntry> as Page<StorageEntry> },
  }),
} as const;

export type Methods = typeof methods;
export type MethodName = keyof Methods;
export const methodNames = Object.keys(methods) as MethodName[];
export type MethodParams<M extends MethodName> = z.input<Methods[M]["params"]>;
export type MethodResult<M extends MethodName> = Methods[M]["example"]["result"];

/** Validates a call before it reaches the host. */
export function parseCall(name: string, params: unknown) {
  if (!(name in methods)) return { ok: false as const, error: `Unknown method ${name}.` };
  const definition = methods[name as MethodName];
  const parsed = definition.params.safeParse(params ?? {});
  if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Check the parameters." };
  return { ok: true as const, name: name as MethodName, params: parsed.data as Record<string, unknown>, definition };
}

export type { JsonValue };
