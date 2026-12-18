import { parseCall, type MethodName, type MethodParams, type MethodResult } from "./methods";
import type { JsonValue } from "./types";

/** Error codes every transport returns. */
export const errorCodes = {
  invalid_params: "The parameters failed validation. The message names the problem.",
  scope_denied: "The installation was not granted the scope this method needs.",
  not_installed: "The app is not installed on this store.",
  forbidden: "The signed-in staff member's role does not allow this action.",
  not_found: "The record does not exist in this store.",
  conflict: "The record changed since it was read. Read it again and retry.",
  limit_reached: "A storage or rate limit was reached.",
  database_update: "The store database needs the latest update before apps can run.",
  unavailable: "The store database could not be reached. Try again shortly.",
  timeout: "The host did not answer in time.",
} as const;
export type ErrorCode = keyof typeof errorCodes;

export class VelarviaError extends Error {
  constructor(public code: ErrorCode, message?: string) {
    super(message ?? errorCodes[code]);
    this.name = "VelarviaError";
  }
}

/** Sends one call to whichever host is running the app. */
export type Transport = (method: MethodName, params: Record<string, unknown>) => Promise<unknown>;

export type Toast = { message: string; tone?: "info" | "success" | "warning" | "critical" };
export type HostActions = {
  toast?: (toast: Toast) => void;
  navigate?: (pageId: string) => void;
  openDashboard?: (path: string) => void;
};

/**
 * Typed client. Every call is validated locally first, so mistakes surface
 * with a clear message before anything leaves the app.
 */
export function createClient(transport: Transport, host: HostActions = {}) {
  async function call<M extends MethodName>(method: M, params?: MethodParams<M>): Promise<MethodResult<M>> {
    const parsed = parseCall(method, params ?? {});
    if (!parsed.ok) throw new VelarviaError("invalid_params", parsed.error);
    return (await transport(method, parsed.params)) as MethodResult<M>;
  }
  const fn = <M extends MethodName>(method: M) => (params?: MethodParams<M>) => call(method, params);
  return {
    call,
    store: { get: () => call("store.get", {}) },
    products: { list: fn("products.list"), get: (params: MethodParams<"products.get">) => call("products.get", params), update: (params: MethodParams<"products.update">) => call("products.update", params) },
    variants: { list: (params?: MethodParams<"variants.list">) => call("variants.list", params) },
    orders: { list: fn("orders.list"), get: (params: MethodParams<"orders.get">) => call("orders.get", params) },
    customers: { list: fn("customers.list"), get: (params: MethodParams<"customers.get">) => call("customers.get", params), update: (params: MethodParams<"customers.update">) => call("customers.update", params) },
    inventory: { movements: (params?: MethodParams<"inventory.movements">) => call("inventory.movements", params), lowStock: (params?: MethodParams<"inventory.lowStock">) => call("inventory.lowStock", params) },
    promotions: { list: () => call("promotions.list", {}) },
    analytics: {
      sales: (params: MethodParams<"analytics.sales">) => call("analytics.sales", params),
      traffic: (params?: MethodParams<"analytics.traffic">) => call("analytics.traffic", params),
      topProducts: (params: MethodParams<"analytics.topProducts">) => call("analytics.topProducts", params),
    },
    storage: {
      get: async <T extends JsonValue = JsonValue>(key: string): Promise<T | null> => {
        const entry = await call("storage.get", { key });
        return entry ? (entry.value as T) : null;
      },
      set: (key: string, value: JsonValue) => call("storage.set", { key, value }),
      delete: (key: string) => call("storage.delete", { key }),
      list: fn("storage.list"),
    },
    /** The merchant's saved app settings, merged over the defaults you pass. */
    settings: async <T extends Record<string, JsonValue>>(defaults: T): Promise<T> => {
      const entry = await call("storage.get", { key: "settings" }).catch(() => null);
      const saved = entry && typeof entry.value === "object" && !Array.isArray(entry.value) ? entry.value : {};
      return { ...defaults, ...(saved as Partial<T>) };
    },
    ui: {
      toast: (message: string, tone: Toast["tone"] = "info") => host.toast?.({ message, tone }),
      navigate: (pageId: string) => host.navigate?.(pageId),
      openDashboard: (path: string) => host.openDashboard?.(path),
    },
  };
}

export type VelarviaClient = ReturnType<typeof createClient>;

/** Fetches every page of a list method, up to a safety cap. */
export async function listAll<T>(
  fetchPage: (page: { limit: number; offset: number }) => Promise<{ items: T[]; total: number }>,
  cap = 2000,
) {
  const items: T[] = [];
  for (let offset = 0; offset < cap; offset += 100) {
    const page = await fetchPage({ limit: 100, offset });
    items.push(...page.items);
    if (items.length >= page.total || page.items.length < 100) break;
  }
  return items.slice(0, cap);
}
