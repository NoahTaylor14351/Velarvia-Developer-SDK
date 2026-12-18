<div align="center">

# Velarvia Developer SDK

**Build apps for Velarvia stores.**
Dashboard pages with your own interface, automations that run when orders and customers arrive, and one typed, permissioned API for store data.

[Documentation](https://velarvia.co.uk/developer/docs) · [API reference](https://velarvia.co.uk/developer/docs/api) · [Sandbox](https://velarvia.co.uk/developer/sandbox) · [Visual editor](https://velarvia.co.uk/developer/editor) · [App Store](https://velarvia.co.uk/ecosystem/apps)

</div>

---

> [!NOTE]
> **Early release (1.1.0).** Custom apps install on one store at a time. Publishing third-party apps to the Velarvia App Store is planned and not open yet. See [What works today](#what-works-today) before you build.

## Contents

- [What you can build](#what-you-can-build)
- [Quick start](#quick-start)
- [Your first app](#your-first-app)
- [How an app runs](#how-an-app-runs)
- [The bundle file](#the-bundle-file)
- [Data API](#data-api)
- [Permissions (scopes)](#permissions-scopes)
- [Events](#events)
- [Flows](#flows)
- [The frame interface](#the-frame-interface)
- [React and the UI kit](#react-and-the-ui-kit)
- [Testing against fake data](#testing-against-fake-data)
- [Limits](#limits)
- [What works today](#what-works-today)
- [Repository layout](#repository-layout)
- [Changelog](#changelog)
- [Support and security](#support-and-security)

## What you can build

| | What it is | How it is built |
|---|---|---|
| **Apps with pages** | New pages inside the merchant dashboard, such as a low-stock board or an order queue. | HTML, CSS and JavaScript running in a sandboxed frame, styled with the `vx-` UI kit so they look at home. |
| **Headless apps** | No pages. Work that runs when an order is paid, an order ships, a customer signs up, or once a day. | Flows: small graphs of trigger, data, logic and action nodes. Draw them in the visual editor or write them as JSON. |
| **Both** | Pages to configure and review, plus flows that do the work in the background. | A bundle with pages and flows. |

Every app reaches store data only through the data API, and only for the permissions the merchant approved when they installed it.

## Quick start

You need Node.js 22 or later.

```bash
git clone https://github.com/NoahTaylor14351/Velarvia-Developer-SDK.git
cd Velarvia-Developer-SDK
npm install
npm test
```

Build a bundle from one of the examples:

```bash
npm run bundle -- examples/low-stock
```

That writes `examples/low-stock/velarvia-app.json`. To try it on a store, open **Apps → Custom apps** in the Velarvia dashboard, upload the file, review the permissions and install it. Store owners and administrators can install apps.

The quickest way to iterate is the [sandbox](https://velarvia.co.uk/developer/sandbox): edit the manifest and script, press Run and see the app against a fake store, then download the bundle. The sandbox and the visual editor need an approved developer account; [apply here](https://velarvia.co.uk/developer/apply).

## Your first app

An app is a folder with a manifest and the files for its pages.

**`manifest.json`** says what the app is and what it needs:

```json
{
  "id": "my-app",
  "name": "My App",
  "version": "0.1.0",
  "publisher": "Your company",
  "category": "Store management",
  "tagline": "A short line about what it does.",
  "description": "A longer description of the app.",
  "scopes": ["read_store"],
  "surfaces": {
    "admin": { "pages": [{ "id": "home", "title": "Home" }] }
  }
}
```

**`index.html`** and **`app.js`** draw the page:

```html
<div class="vx-page">
  <header class="vx-page-header">
    <h1>Hello</h1>
    <p class="vx-text-muted" id="store">Loading…</p>
  </header>
</div>
```

```js
velarvia.ready(({ store }) => {
  document.getElementById("store").textContent = "Running in " + store.name;
});
```

Then `npm run bundle -- path/to/my-app` and upload the result. Four complete apps are in [`examples/`](examples):

| Example | What it shows |
|---|---|
| [`low-stock`](examples/low-stock) | One page and one setting: products under a stock threshold. |
| [`order-desk`](examples/order-desk) | Two pages that switch with `navigate`: an order queue and a weekly report. |
| [`headless`](examples/headless) | No pages: a flow tags every new customer. |
| [`blank`](examples/blank) | The smallest valid app with one page. |

## How an app runs

```mermaid
flowchart LR
  subgraph Dashboard["Velarvia dashboard"]
    Frame["Your app<br/>(sandboxed frame)"]
    Host["Host bridge"]
  end
  API["Data API<br/>checks scopes on every call"]
  DB[("Store database")]
  Frame -- "velarvia.orders.list()" --> Host
  Host --> API --> DB
  Events["Store events<br/>order.created, schedule.daily…"] --> Flows["Your flows"] --> API
```

- Your pages run in a frame with a content security policy that **blocks every network request**: no `fetch`, no remote images, fonts or form posts. Store data comes only through the bridge.
- Every call is validated against the method's parameters and checked against the scopes the merchant granted. A missing scope fails with `scope_denied`.
- Writes use optimistic concurrency: pass the `version` you read, and a record that changed since is refused with `conflict`, so edits are never silently lost.
- Apps never see payment details or passwords.

## The bundle file

A bundle is one JSON document, up to 1 MB, that a merchant uploads:

```json
{
  "format": "velarvia-app@1",
  "manifest": { "id": "my-app", "...": "..." },
  "html": "<div class=\"vx-page\">…</div>",
  "script": "velarvia.ready(async () => { … });",
  "css": "",
  "flows": []
}
```

Check a bundle before you upload it. `validateBundle` runs the same shape checks a store runs on upload:

```ts
import { validateBundle } from "@velarvia/app-sdk";

const result = validateBundle(JSON.parse(text));
if (!result.ok) console.error(result.error);
```

A store also refuses ids that belong to Velarvia's own apps, and the publisher name "Velarvia".

## Data API

Call a method from a page as `velarvia.<group>.<action>(params)`, or as `velarvia.call("<name>", params)`. Full parameters and example results are in the [API reference](https://velarvia.co.uk/developer/docs/api).

| Method | Scope | What it does |
|---|---|---|
| `store.get` | `read_store` | The store the app is running in. |
| `products.list` | `read_products` | Products, newest first. Filter by text in the title or SKU, and by status. |
| `products.get` | `read_products` | One product with its variants. |
| `products.update` | `write_products` | Change a product. Pass the version you read. |
| `variants.list` | `read_products` | Variants of one product, or of every product. |
| `orders.list` | `read_orders` | Orders, newest first. Filter by date (inclusive, UTC) and fulfilment. |
| `orders.get` | `read_orders` | One order with its line items. |
| `customers.list` | `read_customers` | Customers, newest first. Search matches name or email. |
| `customers.get` | `read_customers` | One customer, with the version to pass to `customers.update`. |
| `customers.update` | `write_customers` | Replace a customer's tags or notes. Pass the version you read. |
| `inventory.movements` | `read_inventory` | Recorded stock changes, newest first. |
| `inventory.lowStock` | `read_inventory` | Products and variants at or under a stock threshold. |
| `promotions.list` | `read_promotions` | Discount codes and automatic offers. |
| `analytics.sales` | `read_analytics` | Paid orders, revenue and units by day for up to 366 days. |
| `analytics.topProducts` | `read_analytics` | Best sellers in a date range, ranked by revenue. |
| `analytics.traffic` | `read_analytics` | Storefront visits by day for the last 7, 30 or 90 days. |
| `storage.get` | `app_storage` | Read one of the app's records. `null` when the key has never been set. |
| `storage.set` | `app_storage` | Create or replace one record (JSON, up to 256 KB). |
| `storage.delete` | `app_storage` | Delete one record. Deleting a missing key is not an error. |
| `storage.list` | `app_storage` | The app's records, optionally only keys with a prefix, in key order. |

Money is always in minor units (pence for GBP). `velarvia.money(minor)` formats it in the store's currency.

## Permissions (scopes)

Ask only for what the app needs. Merchants see this list, in these words, before they install.

| Scope | The merchant sees |
|---|---|
| `read_store` | See the store name, handle and currency. |
| `read_products` | See products, variants, prices and stock levels. |
| `write_products` | Change product titles, descriptions, prices and status. |
| `read_orders` | See orders, line items, totals and fulfilment status. |
| `read_customers` | See customer names, email addresses, tags and notes. |
| `write_customers` | Change customer tags and notes. |
| `read_inventory` | See low stock and stock movements with their reasons. |
| `read_promotions` | See discount codes and automatic offers. |
| `read_analytics` | See sales, best sellers and storefront traffic reports. |
| `app_storage` | Keep the app's own records in your store database. |

## Events

List the events an app handles in its manifest, and add a flow for each one. Custom apps handle events with flows.

| Event | When | Delivered today |
|---|---|---|
| `order.created` | A paid order was recorded. | Yes |
| `order.fulfilled` | An order was marked fulfilled. | Yes |
| `customer.created` | A new customer record was created. | Yes |
| `schedule.daily` | Once a day, around 03:00 UTC. | Yes |
| `product.updated` | A product's title, price, status or stock changed. | Not yet |
| `app.installed` | This app was installed on a store. | Not yet |

Delivered events are picked up every few minutes, not instantly.

## Flows

A flow is one trigger followed by nodes joined by edges:

```json
{
  "id": "tag-new-customers",
  "name": "Tag new customers",
  "nodes": [
    { "id": "trigger", "type": "trigger.event", "x": 40, "y": 80, "config": { "event": "customer.created" } },
    { "id": "tag", "type": "action.tagCustomers", "x": 300, "y": 80, "config": { "tag": "new-customer", "mode": "add" } }
  ],
  "edges": [{ "from": "trigger", "to": "tag" }]
}
```

| Kind | Nodes |
|---|---|
| Trigger | `trigger.manual` Run manually · `trigger.event` When a store event happens · `trigger.schedule` Every day |
| Data | `data.products` · `data.orders` · `data.order` (the event's order) · `data.customers` · `data.storage` |
| Logic | `logic.filter` · `logic.condition` · `logic.count` · `logic.sum` · `logic.sort` · `logic.limit` · `logic.template` |
| Action | `action.save` · `action.tagCustomers` · `action.setProductStatus` · `action.notify` |

A flow can only use the data its manifest's scopes allow; `flowScopes(flow)` tells you which scopes a flow needs. Run a flow locally with `runFlow`, and wrap the client in `dryRunClient` to see what it would change without changing anything.

## The frame interface

Inside a page, `window.velarvia` gives you:

| | |
|---|---|
| `velarvia.ready(callback)` | Runs once the host has sent the store and theme. `callback({ app, store, theme })`. |
| `velarvia.<group>.<action>(params)` | Every data API method, returning a promise. |
| `velarvia.storage.read(key)` / `write(key, value)` | Shorthands for the app's own records. |
| `velarvia.h(tag, props, ...children)` | Builds DOM elements without a framework. |
| `velarvia.render(node, target?)` | Replaces the contents of `#app` (or `target`). |
| `velarvia.money(minor, currency?)` | Formats minor units. |
| `velarvia.ui.toast(message, tone?)` | Shows a message in the dashboard. |
| `velarvia.ui.navigate(pageId)` | Switches to another of the app's pages. |

The `vx-` classes (`vx-page`, `vx-card`, `vx-table`, `vx-badge`, `vx-banner`, `vx-empty`, `vx-skeleton` and more) follow the dashboard's light and dark themes. Calls that get no answer within 15 seconds fail with `timeout`.

## React and the UI kit

Velarvia's own App Store apps are written in React with this SDK, and third-party listed apps will be too once publishing opens. Custom bundles use the frame interface above.

```tsx
import { defineApp } from "@velarvia/app-sdk";
import { useQuery } from "@velarvia/app-sdk/react";
import { Page, Card, Skeleton } from "@velarvia/app-sdk/ui";

function ToSend() {
  const orders = useQuery((client) => client.orders.list({ fulfilment: "unfulfilled" }));
  if (orders.loading) return <Skeleton lines={4} />;
  return (
    <Page title="To send" description={`${orders.data?.total ?? 0} orders`}>
      <Card>…</Card>
    </Page>
  );
}

export default defineApp({ manifest, pages: { queue: ToSend } });
```

- **Hooks** (`@velarvia/app-sdk/react`): `useApp`, `useQuery`, `useMutation`, `useStoredValue`, `useMoney`.
- **Components** (`@velarvia/app-sdk/ui`): `Page`, `Card`, `Stack`, `Inline`, `Grid`, `Split`, `Text`, `Button`, `ConfirmButton`, `TextField`, `NumberField`, `Select`, `Checkbox`, `Badge`, `Banner`, `Stat`, `ProgressBar`, `EmptyState`, `Skeleton`, `DataTable`, `Tabs`, `Bars`, plus `downloadCsv`.

## Testing against fake data

The SDK ships the same fake store the sandbox uses: Hollow Oak Goods, with 36 products, 160 orders over 120 days and 48 customers, in GBP. It is deterministic for a seed and enforces scopes like a real store.

```ts
import { createClient, createFakeDataset, fakeTransport } from "@velarvia/app-sdk";

const data = createFakeDataset();
const client = createClient(fakeTransport(data, { scopes: ["read_products"] }));

const { items } = await client.products.list({ status: "active", limit: 10 });
await client.orders.list(); // rejects with code "scope_denied"
```

## Limits

| | Limit |
|---|---|
| Bundle file | 1 MB |
| `html` / `script` / `css` | 300 KB / 600 KB / 200 KB |
| Flows per bundle | 20 (each up to 60 nodes and 120 edges) |
| App storage | 2,000 records per store, 256 KB each |
| Call timeout | 15 seconds |

## What works today

**Works**
- Custom apps: upload, review permissions, install and uninstall on one store. Uninstalling deletes the app's stored records.
- Pages in the dashboard through the frame interface, with the full data API and scope checks.
- Flows for `order.created`, `order.fulfilled`, `customer.created` and `schedule.daily`.
- The sandbox and visual editor at velarvia.co.uk/developer, for approved developers.

**Not yet**
- `product.updated` and `app.installed` are declared but not delivered.
- Storefront blocks: the manifest has a place for them, but stores refuse them in custom apps.
- Publishing to the App Store for every merchant.

## Repository layout

```
src/
  index.ts         Server-safe entry: manifest, scopes, events, methods, client, flows, bundle checks
  manifest.ts      Manifest schema and validateManifest
  methods.ts       Data API registry: parameters, scopes and example results
  client.ts        createClient and VelarviaError
  fake-store.ts    createFakeDataset and fakeTransport
  flows.ts         Flow schema, node catalogue, runFlow and dryRunClient
  frame-runtime.ts The script injected into app frames, and buildFrameDocument
  bundle.ts        Bundle schema and validateBundle
  react.tsx        Hooks (@velarvia/app-sdk/react)
  ui.tsx           Components (@velarvia/app-sdk/ui)
examples/          Four complete apps, each with its bundle
scripts/bundle.mjs Builds velarvia-app.json from an app folder
tests/             Vitest suites for the SDK and the examples
```

The package is TypeScript source; use it with a bundler or a runtime that understands TypeScript. It is not published to npm yet.

## Changelog

**1.1.0 (18 December 2026)**: three new methods, `customers.get`, `inventory.lowStock` and `analytics.topProducts`. No new scopes. A store answers them once its merchant has updated the store database. `useQuery` no longer shows the previous request's error while a new one is loading.

**1.0.0 (11 December 2026)**: first public release.

## Support and security

- Questions and bugs: open an issue in this repository.
- Security problems: please do not open a public issue. Report them privately through [Velarvia support](https://velarvia.co.uk/support/contact-support).

## Licence

© Velarvia Limited. All rights reserved. An open-source licence has not been chosen yet.
