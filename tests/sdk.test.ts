import { describe, expect, it } from "vitest";
import {
  buildFrameDocument, createClient, createFakeDataset, fakeTransport, flowSchema, flowScopes,
  methodNames, methods, parseCall, runFlow, validateManifest, VelarviaError,
} from "../src";

const manifest = {
  id: "stock-watch", name: "Stock Watch", version: "1.0.0", publisher: "Example Ltd", category: "Store management",
  tagline: "Watch low stock.", description: "Lists products that are running out.",
  scopes: ["read_products", "app_storage"], surfaces: { admin: { pages: [{ id: "home", title: "Overview" }] } },
};

describe("manifest", () => {
  it("accepts a valid manifest and fills defaults", () => {
    const result = validateManifest(manifest);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.manifest.events).toEqual([]);
  });
  it("explains problems", () => {
    const result = validateManifest({ ...manifest, id: "Stock Watch", scopes: ["read_everything"] });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems.join(" ")).toMatch(/id:/);
  });
  it("requires a surface or an event", () => {
    expect(validateManifest({ ...manifest, surfaces: {} }).ok).toBe(false);
  });
});

describe("data API", () => {
  it("documents every method with a scope and an example", () => {
    for (const name of methodNames) {
      expect(methods[name].scope).toBeTruthy();
      expect(methods[name].params.safeParse(methods[name].example.params).success, name).toBe(true);
    }
  });
  it("rejects bad parameters before calling the host", async () => {
    expect(parseCall("products.list", { limit: 1000 }).ok).toBe(false);
    const client = createClient(async () => { throw Error("should not be called"); });
    await expect(client.products.get({ id: "nope" })).rejects.toBeInstanceOf(VelarviaError);
  });
  it("enforces scopes in the fake store", async () => {
    const client = createClient(fakeTransport(createFakeDataset(), { scopes: ["read_products"] }));
    expect((await client.products.list({ limit: 5 })).items).toHaveLength(5);
    await expect(client.orders.list()).rejects.toMatchObject({ code: "scope_denied" });
  });
  it("refuses stale writes", async () => {
    const data = createFakeDataset();
    const client = createClient(fakeTransport(data));
    const product = data.products[0];
    await client.products.update({ id: product.id, version: product.version, patch: { priceMinor: 999 } });
    await expect(client.products.update({ id: product.id, version: product.version - 1 || 99, patch: { priceMinor: 1 } })).rejects.toMatchObject({ code: "conflict" });
  });
  it("is deterministic for a seed", () => {
    expect(createFakeDataset(7).products[0]).toEqual(createFakeDataset(7).products[0]);
  });
  it("keeps app storage", async () => {
    const client = createClient(fakeTransport(createFakeDataset()));
    await client.storage.set("run:1", { done: true });
    expect(await client.storage.get("run:1")).toEqual({ done: true });
    expect((await client.storage.list({ prefix: "run:" })).total).toBe(1);
    expect(await client.settings({ threshold: 5 })).toEqual({ threshold: 5 });
  });
});

describe("flows", () => {
  const flow = flowSchema.parse({
    id: "low-stock", name: "Low stock",
    nodes: [
      { id: "t", type: "trigger.manual", x: 0, y: 0 },
      { id: "p", type: "data.products", x: 0, y: 0, config: { status: "active", limit: 100 } },
      { id: "f", type: "logic.filter", x: 0, y: 0, config: { field: "stock", operator: "lt", value: "5" } },
      { id: "m", type: "logic.template", x: 0, y: 0, config: { template: "{{count}} low" } },
      { id: "n", type: "action.notify", x: 0, y: 0 },
      { id: "s", type: "action.save", x: 0, y: 0, config: { key: "low" } },
    ],
    edges: [{ from: "t", to: "p" }, { from: "p", to: "f" }, { from: "f", to: "m" }, { from: "m", to: "n" }, { from: "f", to: "s" }],
  });
  it("lists the scopes it needs", () => {
    expect(flowScopes(flow).sort()).toEqual(["app_storage", "read_products"]);
  });
  it("runs against fake data", async () => {
    const data = createFakeDataset();
    const run = await runFlow(flow, createClient(fakeTransport(data)));
    const low = data.products.filter((product) => product.status === "active" && product.stock < 5).length;
    expect(run.ok).toBe(true);
    expect(run.messages).toEqual([`${low} low`]);
    expect((data.storage.get("low")?.value as unknown[]).length).toBe(low);
  });
  it("rejects a flow with two triggers", () => {
    expect(flowSchema.safeParse({ ...flow, nodes: [...flow.nodes, { id: "t2", type: "trigger.schedule", x: 0, y: 0 }] }).success).toBe(false);
  });
});

describe("frames", () => {
  it("blocks network access and escapes closing tags", () => {
    const html = buildFrameDocument({ script: "console.log('</script><script>alert(1)')" });
    expect(html).toContain("connect-src 'none'");
    expect(html).not.toContain("</script><script>alert(1)");
  });
});
