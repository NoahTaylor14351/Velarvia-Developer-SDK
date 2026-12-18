import { VelarviaError, type Transport } from "./client";
import { methods, parseCall, type MethodName } from "./methods";
import type { Customer, InventoryMovement, JsonValue, Order, Product, Promotion, StorageEntry, Store, Variant } from "./types";

/**
 * A deterministic fake store used by the developer sandbox, the visual
 * editor and SDK tests. The same seed always produces the same store, so a
 * bug seen once can be seen again.
 */
export type FakeDataset = {
  store: Store;
  products: Product[];
  variants: Variant[];
  orders: Order[];
  customers: Customer[];
  movements: InventoryMovement[];
  promotions: Promotion[];
  storage: Map<string, StorageEntry>;
};

function random(seed: number) {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}

function uuid(next: () => number) {
  const hex = Array.from({ length: 32 }, () => Math.floor(next() * 16).toString(16)).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

const adjectives = ["Linen", "Oak", "Stoneware", "Merino", "Copper", "Walnut", "Waxed", "Organic", "Hand-thrown", "Recycled", "Cedar", "Indigo"];
const nouns = ["apron", "mug", "throw", "candle", "tote", "notebook", "planter", "serving board", "scarf", "lamp", "bowl", "tea towel", "jug", "cushion"];
const firstNames = ["Sam", "Priya", "Owen", "Amara", "Leo", "Isla", "Noor", "Callum", "Freya", "Tom", "Zara", "Ethan", "Maya", "Rhys", "Ada"];
const lastNames = ["Patel", "Jones", "Okafor", "Hughes", "Khan", "Murray", "Evans", "Clarke", "Singh", "Price", "Walsh", "Reid"];
const countries = ["GB", "GB", "GB", "GB", "IE", "FR", "DE", "NL", "US"];

export function createFakeDataset(seed = 2027, now = new Date("2026-12-11T12:00:00Z")): FakeDataset {
  const next = random(seed);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(next() * list.length)];
  const store: Store = { id: uuid(next), name: "Hollow Oak Goods", handle: "hollow-oak", currency: "GBP" };
  const products: Product[] = [];
  const variants: Variant[] = [];
  const used = new Set<string>();
  for (let index = 0; products.length < 36; index++) {
    const title = `${pick(adjectives)} ${pick(nouns)}`;
    if (used.has(title)) continue;
    used.add(title);
    const handle = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const hasVariants = next() < 0.3;
    const status = next() < 0.12 ? "draft" : next() < 0.05 ? "archived" : "active";
    const product: Product = {
      id: uuid(next),
      title,
      handle,
      description: next() < 0.2 ? "" : `${title} made in small batches. Care: wipe clean or hand wash.`,
      sku: next() < 0.1 ? "" : `${handle.slice(0, 3).toUpperCase()}-${100 + index}`,
      priceMinor: Math.round((8 + next() * 92)) * 100 - (next() < 0.5 ? 5 : 0),
      stock: next() < 0.15 ? 0 : Math.floor(next() * 60),
      status,
      hasVariants,
      createdAt: new Date(now.getTime() - (200 - index * 5) * 86400000).toISOString(),
      version: 1 + Math.floor(next() * 4),
    };
    products.push(product);
    if (hasVariants)
      for (const size of ["Small", "Medium", "Large"])
        variants.push({ id: uuid(next), productId: product.id, title: size, options: [size], sku: product.sku ? `${product.sku}-${size[0]}` : "", priceMinor: product.priceMinor + (size === "Large" ? 400 : 0), stock: Math.floor(next() * 20), status: product.status });
  }
  const customers: Customer[] = Array.from({ length: 48 }, (_, index) => {
    const name = `${pick(firstNames)} ${pick(lastNames)}`;
    return {
      id: uuid(next),
      email: `${name.toLowerCase().replace(" ", ".")}${index}@example.com`,
      name,
      notes: "",
      tags: next() < 0.15 ? ["wholesale"] : next() < 0.1 ? ["vip"] : [],
      createdAt: new Date(now.getTime() - Math.floor(next() * 300) * 86400000).toISOString(),
      version: 1,
    };
  });
  const sellable = products.filter((product) => product.status === "active");
  const orders: Order[] = [];
  for (let index = 0; index < 160; index++) {
    const customer = pick(customers);
    const created = new Date(now.getTime() - Math.floor(next() * 120 * 86400000));
    const items = Array.from({ length: 1 + Math.floor(next() * 3) }, () => {
      const product = pick(sellable);
      return { productId: product.id, variantId: null, title: product.title, sku: product.sku, quantity: 1 + Math.floor(next() * 2), unitMinor: product.priceMinor, discountMinor: 0 };
    });
    const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitMinor, 0);
    const shipping = subtotal > 5000 ? 0 : 395;
    const fulfilled = now.getTime() - created.getTime() > 3 * 86400000 ? next() < 0.92 : next() < 0.3;
    orders.push({
      id: uuid(next), number: 1001 + index, currency: "GBP", subtotalMinor: subtotal, shippingMinor: shipping, taxMinor: 0, discountMinor: 0,
      totalMinor: subtotal + shipping, customerId: customer.id, customerEmail: customer.email, customerName: customer.name,
      country: pick(countries), fulfilment: fulfilled ? "fulfilled" : "unfulfilled",
      trackingNumber: fulfilled && next() < 0.85 ? `RM${Math.floor(next() * 1e9)}GB` : null, promotionCode: next() < 0.1 ? "WINTER10" : null,
      createdAt: created.toISOString(), fulfilledAt: fulfilled ? new Date(created.getTime() + 86400000 * (1 + Math.floor(next() * 3))).toISOString() : null,
      items,
    });
  }
  orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const movements: InventoryMovement[] = products.slice(0, 24).flatMap((product) =>
    Array.from({ length: 3 }, (_, index) => ({
      id: uuid(next), productId: product.id, variantId: null, delta: index === 0 ? 30 : -Math.ceil(next() * 6), stockAfter: product.stock,
      reason: index === 0 ? "received" : "sale", note: "", createdAt: new Date(now.getTime() - (40 - index * 10) * 86400000).toISOString(),
    })),
  );
  const promotions: Promotion[] = [
    { id: uuid(next), name: "Winter 10%", code: "WINTER10", automatic: false, enabled: true, kind: "percentage", value: 1000, startsAt: "2026-12-01T00:00:00Z", endsAt: "2027-01-05T00:00:00Z", maxUses: 500 },
    { id: uuid(next), name: "Free delivery over £50", code: null, automatic: true, enabled: true, kind: "free_shipping", value: 0, startsAt: null, endsAt: null, maxUses: null },
  ];
  return { store, products, variants, orders, customers, movements, promotions, storage: new Map() };
}

const page = <T,>(items: T[], params: Record<string, unknown>) => {
  const limit = Number(params.limit ?? 50);
  const offset = Number(params.offset ?? 0);
  return { items: items.slice(offset, offset + limit), total: items.length, offset, limit };
};
const dayOf = (iso: string) => iso.slice(0, 10);

/** Runs data API calls against a fake dataset, enforcing scopes like the real host. */
export function fakeTransport(data: FakeDataset, options: { scopes?: readonly string[]; latencyMs?: number; log?: (entry: { method: MethodName; params: unknown; ok: boolean; ms: number }) => void } = {}): Transport {
  return async (method, params) => {
    const started = Date.now();
    try {
      // Validate exactly as the host does, so sandbox errors match production.
      const call = parseCall(method, params);
      if (!call.ok) throw new VelarviaError("invalid_params", call.error);
      const scope = methods[call.name].scope;
      if (options.scopes && !options.scopes.includes(scope)) throw new VelarviaError("scope_denied", `Add the ${scope} scope to your manifest to call ${method}.`);
      if (options.latencyMs) await new Promise((resolve) => setTimeout(resolve, options.latencyMs));
      const result = execute(data, call.name, call.params);
      options.log?.({ method, params, ok: true, ms: Date.now() - started });
      return structuredClone(result);
    } catch (error) {
      options.log?.({ method, params, ok: false, ms: Date.now() - started });
      throw error;
    }
  };
}

function execute(data: FakeDataset, method: MethodName, params: Record<string, unknown>): unknown {
  const find = <T extends { id: string }>(list: T[], id: unknown) => {
    const record = list.find((entry) => entry.id === id);
    if (!record) throw new VelarviaError("not_found");
    return record;
  };
  switch (method) {
    case "store.get":
      return data.store;
    case "products.list": {
      const search = String(params.search ?? "").toLowerCase();
      const list = data.products
        .filter((product) => !params.status || product.status === params.status)
        .filter((product) => !search || `${product.title} ${product.sku}`.toLowerCase().includes(search))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return page(list, params);
    }
    case "products.get": {
      const product = find(data.products, params.id);
      return { ...product, variants: data.variants.filter((variant) => variant.productId === product.id) };
    }
    case "products.update": {
      const product = find(data.products, params.id);
      if (product.version !== params.version) throw new VelarviaError("conflict");
      Object.assign(product, params.patch, { version: product.version + 1 });
      return product;
    }
    case "variants.list":
      return page(data.variants.filter((variant) => !params.productId || variant.productId === params.productId), params);
    case "orders.list": {
      const list = data.orders
        .filter((order) => !params.since || dayOf(order.createdAt) >= String(params.since))
        .filter((order) => !params.until || dayOf(order.createdAt) <= String(params.until))
        .filter((order) => !params.fulfilment || order.fulfilment === params.fulfilment)
        .map((order) => (params.includeItems ? order : { ...order, items: undefined }));
      return page(list, params);
    }
    case "orders.get":
      return find(data.orders, params.id);
    case "customers.list": {
      const search = String(params.search ?? "").toLowerCase();
      return page(
        data.customers
          .filter((customer) => !search || `${customer.name} ${customer.email}`.toLowerCase().includes(search))
          .filter((customer) => !params.tag || customer.tags.includes(String(params.tag)))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        params,
      );
    }
    case "customers.get":
      return find(data.customers, params.id);
    case "customers.update": {
      const customer = find(data.customers, params.id);
      if (customer.version !== params.version) throw new VelarviaError("conflict");
      if (params.tags) customer.tags = [...new Set(params.tags as string[])];
      if (typeof params.notes === "string") customer.notes = params.notes;
      customer.version += 1;
      return customer;
    }
    case "inventory.movements":
      return page(
        data.movements
          .filter((movement) => !params.productId || movement.productId === params.productId)
          .filter((movement) => !params.since || dayOf(movement.createdAt) >= String(params.since))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        params,
      );
    case "inventory.lowStock": {
      const threshold = Number(params.threshold ?? 5);
      const active = new Map(data.products.filter((product) => product.status === "active").map((product) => [product.id, product]));
      const low = [
        ...[...active.values()].filter((product) => !product.hasVariants && product.stock <= threshold)
          .map((product) => ({ productId: product.id, variantId: null, title: product.title, sku: product.sku, stock: product.stock })),
        ...data.variants.filter((variant) => active.get(variant.productId)?.hasVariants && variant.stock <= threshold)
          .map((variant) => ({ productId: variant.productId, variantId: variant.id, title: `${active.get(variant.productId)!.title} · ${variant.title}`, sku: variant.sku, stock: variant.stock })),
      ].sort((a, b) => a.stock - b.stock || a.title.localeCompare(b.title));
      return { ...page(low, params), threshold };
    }
    case "promotions.list":
      return data.promotions;
    case "analytics.topProducts": {
      const from = String(params.from), to = String(params.to);
      const ranked = new Map<string, { productId: string; title: string; sku: string; units: number; revenueMinor: number; orders: number }>();
      for (const order of data.orders) {
        const day = dayOf(order.createdAt);
        if (day < from || day > to) continue;
        const seen = new Set<string>();
        for (const item of order.items ?? []) {
          if (!item.productId) continue;
          const entry = ranked.get(item.productId) ?? { productId: item.productId, title: item.title, sku: item.sku, units: 0, revenueMinor: 0, orders: 0 };
          entry.units += item.quantity;
          entry.revenueMinor += item.quantity * item.unitMinor - item.discountMinor;
          if (!seen.has(item.productId)) { entry.orders += 1; seen.add(item.productId); }
          ranked.set(item.productId, entry);
        }
      }
      const items = [...ranked.values()].sort((a, b) => b.revenueMinor - a.revenueMinor || b.units - a.units || a.title.localeCompare(b.title)).slice(0, Number(params.limit ?? 10));
      return { from, to, currency: data.store.currency, items };
    }
    case "analytics.sales": {
      const from = String(params.from), to = String(params.to);
      const byDay = new Map<string, { day: string; orders: number; revenueMinor: number; units: number }>();
      for (let time = Date.parse(from); time <= Date.parse(to); time += 86400000) {
        const day = new Date(time).toISOString().slice(0, 10);
        byDay.set(day, { day, orders: 0, revenueMinor: 0, units: 0 });
      }
      for (const order of data.orders) {
        const entry = byDay.get(dayOf(order.createdAt));
        if (!entry) continue;
        entry.orders += 1;
        entry.revenueMinor += order.totalMinor;
        entry.units += (order.items ?? []).reduce((sum, item) => sum + item.quantity, 0);
      }
      const days = [...byDay.values()];
      const totals = days.reduce((sum, day) => ({ orders: sum.orders + day.orders, revenueMinor: sum.revenueMinor + day.revenueMinor, units: sum.units + day.units }), { orders: 0, revenueMinor: 0, units: 0 });
      return { from, to, currency: data.store.currency, days, totals: { ...totals, averageOrderMinor: totals.orders ? Math.round(totals.revenueMinor / totals.orders) : null } };
    }
    case "analytics.traffic": {
      const count = Number(params.days ?? 30);
      const end = Date.parse("2026-12-11T00:00:00Z");
      const days = Array.from({ length: count }, (_, index) => {
        const day = new Date(end - (count - 1 - index) * 86400000).toISOString().slice(0, 10);
        const purchases = data.orders.filter((order) => dayOf(order.createdAt) === day).length;
        const sessions = 40 + ((index * 37) % 55) + purchases * 12;
        return { day, sessions, pageViews: sessions * 3, purchases };
      });
      const totals = days.reduce((sum, day) => ({ sessions: sum.sessions + day.sessions, pageViews: sum.pageViews + day.pageViews, purchases: sum.purchases + day.purchases }), { sessions: 0, pageViews: 0, purchases: 0 });
      return { days, totals: { ...totals, conversionRate: totals.sessions ? totals.purchases / totals.sessions : null } };
    }
    case "storage.get":
      return data.storage.get(String(params.key)) ?? null;
    case "storage.set": {
      const key = String(params.key);
      if (!data.storage.has(key) && data.storage.size >= 2000) throw new VelarviaError("limit_reached", "This app already keeps 2,000 records in this store.");
      if (JSON.stringify(params.value).length > 262144) throw new VelarviaError("limit_reached", "A record can be up to 256 KB.");
      const entry = { key, value: params.value as JsonValue, updatedAt: new Date().toISOString() };
      data.storage.set(key, entry);
      return entry;
    }
    case "storage.delete":
      data.storage.delete(String(params.key));
      return { deleted: true };
    case "storage.list": {
      const prefix = String(params.prefix ?? "");
      return page([...data.storage.values()].filter((entry) => entry.key.startsWith(prefix)).sort((a, b) => a.key.localeCompare(b.key)), params);
    }
  }
}
