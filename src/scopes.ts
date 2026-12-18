/**
 * Permission scopes. An app declares the scopes it needs in its manifest; the
 * merchant sees them before installing, and the host refuses any call whose
 * scope the installation was not granted.
 */
export const scopes = {
  read_store: "See the store name, handle and currency.",
  read_products: "See products, variants, prices and stock levels.",
  write_products: "Change product titles, descriptions, prices and status.",
  read_orders: "See orders, line items, totals and fulfilment status.",
  read_customers: "See customer names, email addresses, tags and notes.",
  write_customers: "Change customer tags and notes.",
  read_inventory: "See low stock and stock movements with their reasons.",
  read_promotions: "See discount codes and automatic offers.",
  read_analytics: "See sales, best sellers and storefront traffic reports.",
  app_storage: "Keep the app's own records in your store database.",
} as const;

export type Scope = keyof typeof scopes;
export const scopeNames = Object.keys(scopes) as Scope[];

/** Scopes that let an app change store data rather than only read it. */
export const writeScopes: readonly Scope[] = ["write_products", "write_customers"];

/** Plain-language grouping for the install screen. */
export function describeScopes(requested: readonly Scope[]) {
  return requested.map((scope) => ({
    scope,
    description: scopes[scope],
    writes: writeScopes.includes(scope),
  }));
}
