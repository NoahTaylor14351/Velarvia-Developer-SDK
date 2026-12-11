import { z } from "zod";
import type { VelarviaClient } from "./client";
import { eventNames, type EventName } from "./events";
import type { Scope } from "./scopes";
import type { JsonValue } from "./types";

/**
 * Visual scripts ("flows"). A flow is a graph: one trigger node, then data,
 * logic and action nodes joined by edges. The same interpreter runs flows in
 * the developer sandbox (against fake data) and on the host (against a real
 * store), always through the data API and its scopes.
 */

type ConfigField =
  | { key: string; label: string; type: "text"; placeholder?: string; default?: string }
  | { key: string; label: string; type: "number"; default?: number; min?: number; max?: number }
  | { key: string; label: string; type: "select"; options: readonly { value: string; label: string }[]; default?: string };

export type NodeKind = "trigger" | "data" | "logic" | "action";
type NodeSpec = {
  kind: NodeKind;
  label: string;
  summary: string;
  scope?: Scope;
  outputs: readonly string[];
  config: readonly ConfigField[];
};

const operators = [
  { value: "eq", label: "is" }, { value: "neq", label: "is not" }, { value: "gt", label: "is greater than" },
  { value: "lt", label: "is less than" }, { value: "contains", label: "contains" }, { value: "empty", label: "is empty" },
  { value: "notEmpty", label: "is not empty" },
] as const;
const field = (label = "Field") => ({ key: "field", label, type: "text" as const, placeholder: "e.g. stock or totalMinor" });

export const nodeCatalogue = {
  "trigger.manual": { kind: "trigger", label: "Run manually", summary: "Starts when someone presses Run.", outputs: ["out"], config: [] },
  "trigger.event": { kind: "trigger", label: "When a store event happens", summary: "Starts with the event's payload.", outputs: ["out"], config: [{ key: "event", label: "Event", type: "select", options: eventNames.map((value) => ({ value, label: value })), default: "order.created" }] },
  "trigger.schedule": { kind: "trigger", label: "Every day", summary: "Starts once a day, around 03:00 UTC.", outputs: ["out"], config: [] },
  "data.products": { kind: "data", label: "Get products", summary: "Products matching a status, up to the limit.", scope: "read_products", outputs: ["out"], config: [{ key: "status", label: "Status", type: "select", options: [{ value: "", label: "Any" }, { value: "active", label: "Active" }, { value: "draft", label: "Draft" }, { value: "archived", label: "Archived" }], default: "active" }, { key: "limit", label: "Up to", type: "number", default: 100, min: 1, max: 500 }] },
  "data.orders": { kind: "data", label: "Get orders", summary: "Orders from the last number of days.", scope: "read_orders", outputs: ["out"], config: [{ key: "days", label: "Last days", type: "number", default: 7, min: 1, max: 366 }, { key: "fulfilment", label: "Fulfilment", type: "select", options: [{ value: "", label: "Any" }, { value: "unfulfilled", label: "Unfulfilled" }, { value: "fulfilled", label: "Fulfilled" }], default: "" }] },
  "data.order": { kind: "data", label: "Get the event's order", summary: "The order named by the incoming orderId.", scope: "read_orders", outputs: ["out"], config: [] },
  "data.customers": { kind: "data", label: "Get customers", summary: "Customers, optionally with a tag.", scope: "read_customers", outputs: ["out"], config: [{ key: "tag", label: "Tag", type: "text", placeholder: "Leave empty for all" }, { key: "limit", label: "Up to", type: "number", default: 100, min: 1, max: 500 }] },
  "data.storage": { kind: "data", label: "Read a saved value", summary: "A record from the app's storage.", scope: "app_storage", outputs: ["out"], config: [{ key: "key", label: "Key", type: "text" }] },
  "logic.filter": { kind: "logic", label: "Keep items where", summary: "Keeps list items that match the condition.", outputs: ["out"], config: [field(), { key: "operator", label: "Condition", type: "select", options: operators, default: "lt" }, { key: "value", label: "Value", type: "text" }] },
  "logic.condition": { kind: "logic", label: "If", summary: "Sends the input to Yes or No.", outputs: ["yes", "no"], config: [field("Field (leave empty to test the input itself)"), { key: "operator", label: "Condition", type: "select", options: operators, default: "gt" }, { key: "value", label: "Value", type: "text" }] },
  "logic.count": { kind: "logic", label: "Count", summary: "The number of items in a list.", outputs: ["out"], config: [] },
  "logic.sum": { kind: "logic", label: "Add up", summary: "The total of one field across a list.", outputs: ["out"], config: [field()] },
  "logic.sort": { kind: "logic", label: "Sort", summary: "Orders a list by a field.", outputs: ["out"], config: [field(), { key: "direction", label: "Direction", type: "select", options: [{ value: "asc", label: "Lowest first" }, { value: "desc", label: "Highest first" }], default: "asc" }] },
  "logic.limit": { kind: "logic", label: "Take the first", summary: "Keeps the first items of a list.", outputs: ["out"], config: [{ key: "count", label: "Items", type: "number", default: 10, min: 1, max: 500 }] },
  "logic.template": { kind: "logic", label: "Write text", summary: "Builds text. {{field}} inserts a value; {{count}} the list length.", outputs: ["out"], config: [{ key: "template", label: "Text", type: "text", placeholder: "{{count}} products are low on stock" }] },
  "action.save": { kind: "action", label: "Save value", summary: "Saves the input in the app's storage.", scope: "app_storage", outputs: ["out"], config: [{ key: "key", label: "Key", type: "text" }] },
  "action.tagCustomers": { kind: "action", label: "Tag customers", summary: "Adds or removes a tag on every customer in the input.", scope: "write_customers", outputs: ["out"], config: [{ key: "tag", label: "Tag", type: "text" }, { key: "mode", label: "Action", type: "select", options: [{ value: "add", label: "Add tag" }, { value: "remove", label: "Remove tag" }], default: "add" }] },
  "action.setProductStatus": { kind: "action", label: "Set product status", summary: "Changes the status of every product in the input.", scope: "write_products", outputs: ["out"], config: [{ key: "status", label: "Status", type: "select", options: [{ value: "draft", label: "Draft" }, { value: "active", label: "Active" }, { value: "archived", label: "Archived" }], default: "draft" }] },
  "action.notify": { kind: "action", label: "Record a message", summary: "Adds a message to the run log and the app's activity.", outputs: ["out"], config: [{ key: "message", label: "Message", type: "text", placeholder: "Leave empty to log the input" }] },
} as const satisfies Record<string, NodeSpec>;

export type NodeType = keyof typeof nodeCatalogue;
export const nodeTypes = Object.keys(nodeCatalogue) as [NodeType, ...NodeType[]];

export const flowSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,48}$/),
  name: z.string().trim().min(1).max(80),
  nodes: z.array(z.object({
    id: z.string().regex(/^[A-Za-z0-9_-]{1,24}$/),
    type: z.enum(nodeTypes),
    x: z.number().finite(),
    y: z.number().finite(),
    config: z.record(z.string(), z.union([z.string().max(500), z.number().finite()])).default({}),
  })).min(1).max(60),
  edges: z.array(z.object({ from: z.string(), port: z.string().default("out"), to: z.string() })).max(120),
}).superRefine((flow, ctx) => {
  const ids = new Set(flow.nodes.map((node) => node.id));
  if (ids.size !== flow.nodes.length) ctx.addIssue({ code: "custom", message: "Two nodes share an id." });
  const triggers = flow.nodes.filter((node) => nodeCatalogue[node.type].kind === "trigger");
  if (triggers.length !== 1) ctx.addIssue({ code: "custom", message: "A flow needs exactly one trigger." });
  for (const edge of flow.edges) {
    const from = flow.nodes.find((node) => node.id === edge.from);
    if (!from || !ids.has(edge.to)) ctx.addIssue({ code: "custom", message: "An edge points to a missing node." });
    else if (!(nodeCatalogue[from.type].outputs as readonly string[]).includes(edge.port)) ctx.addIssue({ code: "custom", message: `${nodeCatalogue[from.type].label} has no ${edge.port} output.` });
    if (flow.nodes.find((node) => node.id === edge.to && nodeCatalogue[node.type].kind === "trigger")) ctx.addIssue({ code: "custom", message: "Nothing can lead into a trigger." });
  }
});
export type Flow = z.infer<typeof flowSchema>;

/** The scopes a flow needs, from the nodes it uses. */
export function flowScopes(flow: Pick<Flow, "nodes">): Scope[] {
  const needed = new Set<Scope>();
  for (const node of flow.nodes) {
    const scope = (nodeCatalogue[node.type] as NodeSpec).scope;
    if (scope) needed.add(scope);
  }
  if (needed.has("write_products")) needed.add("read_products");
  if (needed.has("write_customers")) needed.add("read_customers");
  return [...needed];
}

export type FlowLogEntry = { node: string; label: string; ok: boolean; detail: string };
export type FlowRun = { ok: boolean; log: FlowLogEntry[]; changes: number; messages: string[] };

const read = (value: unknown, path: string): unknown =>
  path.trim() === "" ? value : path.split(".").reduce<unknown>((current, key) => (current && typeof current === "object" ? (current as Record<string, unknown>)[key] : undefined), value);

function test(value: unknown, operator: string, expected: string) {
  const number = Number(expected);
  const numeric = expected.trim() !== "" && Number.isFinite(number);
  switch (operator) {
    case "eq": return numeric && typeof value === "number" ? value === number : String(value ?? "") === expected;
    case "neq": return numeric && typeof value === "number" ? value !== number : String(value ?? "") !== expected;
    case "gt": return Number(value) > number;
    case "lt": return Number(value) < number;
    case "contains": return Array.isArray(value) ? value.map(String).includes(expected) : String(value ?? "").toLowerCase().includes(expected.toLowerCase());
    case "empty": return value == null || value === "" || (Array.isArray(value) && value.length === 0);
    case "notEmpty": return !(value == null || value === "" || (Array.isArray(value) && value.length === 0));
    default: return false;
  }
}

const describe = (value: unknown) =>
  Array.isArray(value) ? `${value.length} item${value.length === 1 ? "" : "s"}` : value == null ? "nothing" : typeof value === "object" ? "1 record" : String(value).slice(0, 80);

/**
 * Runs a flow. Stops after 200 steps or 100 changes, so a mistake cannot
 * loop forever or edit a whole catalogue by accident.
 */
export async function runFlow(flow: Flow, client: VelarviaClient, input: { event?: EventName; payload?: Record<string, JsonValue> } = {}, today = new Date()): Promise<FlowRun> {
  const log: FlowLogEntry[] = [];
  const messages: string[] = [];
  let changes = 0;
  let steps = 0;
  const nodes = new Map(flow.nodes.map((node) => [node.id, node]));
  const trigger = flow.nodes.find((node) => nodeCatalogue[node.type].kind === "trigger");
  if (!trigger) return { ok: false, log: [{ node: "", label: "Flow", ok: false, detail: "No trigger." }], changes, messages };
  if (trigger.type === "trigger.event" && input.event && trigger.config.event !== input.event)
    return { ok: true, log: [{ node: trigger.id, label: "Trigger", ok: true, detail: `Skipped: listens for ${trigger.config.event}.` }], changes, messages };
  const queue: { id: string; value: unknown }[] = [{ id: trigger.id, value: input.payload ?? {} }];
  while (queue.length) {
    if (++steps > 200) { log.push({ node: "", label: "Flow", ok: false, detail: "Stopped after 200 steps." }); return { ok: false, log, changes, messages }; }
    const { id, value } = queue.shift()!;
    const node = nodes.get(id)!;
    const spec = nodeCatalogue[node.type];
    const config = node.config;
    const text = (key: string) => String(config[key] ?? "");
    const number = (key: string, fallback: number) => (Number.isFinite(Number(config[key])) && config[key] !== "" ? Number(config[key]) : fallback);
    const list = Array.isArray(value) ? value : value == null ? [] : [value];
    let outputs: Record<string, unknown> = {};
    try {
      switch (node.type) {
        case "trigger.manual": case "trigger.event": case "trigger.schedule":
          outputs = { out: value }; break;
        case "data.products": {
          const items: unknown[] = [];
          const cap = Math.min(500, number("limit", 100));
          for (let offset = 0; items.length < cap; offset += 100) {
            const page = await client.products.list({ status: (text("status") || undefined) as "active" | undefined, limit: 100, offset });
            items.push(...page.items);
            if (page.items.length < 100) break;
          }
          outputs = { out: items.slice(0, cap) }; break;
        }
        case "data.orders": {
          const since = new Date(today.getTime() - (number("days", 7) - 1) * 86400000).toISOString().slice(0, 10);
          const items: unknown[] = [];
          for (let offset = 0; offset < 1000; offset += 100) {
            const page = await client.orders.list({ since, fulfilment: (text("fulfilment") || undefined) as "fulfilled" | undefined, includeItems: true, limit: 100, offset });
            items.push(...page.items);
            if (page.items.length < 100) break;
          }
          outputs = { out: items }; break;
        }
        case "data.order": {
          const orderId = read(value, "orderId");
          if (typeof orderId !== "string") throw Error("The input has no orderId.");
          outputs = { out: await client.orders.get({ id: orderId }) }; break;
        }
        case "data.customers": {
          const page = await client.customers.list({ tag: text("tag") || undefined, limit: Math.min(100, number("limit", 100)) });
          outputs = { out: page.items }; break;
        }
        case "data.storage":
          outputs = { out: await client.storage.get(text("key")) }; break;
        case "logic.filter":
          outputs = { out: list.filter((item) => test(read(item, text("field")), text("operator"), text("value"))) }; break;
        case "logic.condition": {
          const passed = test(read(value, text("field")), text("operator"), text("value"));
          outputs = passed ? { yes: value } : { no: value }; break;
        }
        case "logic.count": outputs = { out: list.length }; break;
        case "logic.sum": outputs = { out: list.reduce<number>((sum, item) => sum + (Number(read(item, text("field"))) || 0), 0) }; break;
        case "logic.sort": {
          const direction = text("direction") === "desc" ? -1 : 1;
          outputs = { out: [...list].sort((a, b) => { const left = read(a, text("field")), right = read(b, text("field")); return (typeof left === "number" && typeof right === "number" ? left - right : String(left).localeCompare(String(right))) * direction; }) }; break;
        }
        case "logic.limit": outputs = { out: list.slice(0, number("count", 10)) }; break;
        case "logic.template":
          outputs = { out: text("template").replace(/\{\{\s*([A-Za-z0-9_.]+)\s*\}\}/g, (_, key: string) => key === "count" && Array.isArray(value) ? String(value.length) : String(read(value, key) ?? "")) }; break;
        case "action.save":
          await client.storage.set(text("key"), (value ?? null) as JsonValue); changes++;
          outputs = { out: value }; break;
        case "action.tagCustomers": {
          const tag = text("tag").trim();
          if (!tag) throw Error("Choose a tag.");
          for (const customer of list as { id: string; version: number; tags: string[] }[]) {
            if (changes >= 100) throw Error("Stopped after 100 changes.");
            const tags = text("mode") === "remove" ? customer.tags.filter((entry) => entry !== tag) : [...new Set([...customer.tags, tag])];
            if (tags.length === customer.tags.length && tags.every((entry, index) => entry === customer.tags[index])) continue;
            await client.customers.update({ id: customer.id, version: customer.version, tags }); changes++;
          }
          outputs = { out: value }; break;
        }
        case "action.setProductStatus": {
          const status = text("status") as "draft" | "active" | "archived";
          for (const product of list as { id: string; version: number; status: string }[]) {
            if (changes >= 100) throw Error("Stopped after 100 changes.");
            if (product.status === status) continue;
            await client.products.update({ id: product.id, version: product.version, patch: { status } }); changes++;
          }
          outputs = { out: value }; break;
        }
        case "action.notify": {
          const message = (text("message") || (typeof value === "string" ? value : describe(value))).slice(0, 300);
          messages.push(message);
          outputs = { out: value }; break;
        }
      }
      log.push({ node: id, label: spec.label, ok: true, detail: Object.entries(outputs).map(([port, out]) => `${port === "out" ? "" : `${port}: `}${describe(out)}`).join(", ") || "done" });
    } catch (error) {
      log.push({ node: id, label: spec.label, ok: false, detail: error instanceof Error ? error.message : "Failed." });
      return { ok: false, log, changes, messages };
    }
    for (const edge of flow.edges)
      if (edge.from === id && edge.port in outputs) queue.push({ id: edge.to, value: outputs[edge.port] });
  }
  return { ok: true, log, changes, messages };
}

/**
 * A client that reads normally but skips every write, so a flow can be test
 * run against a real store without changing it. Changes are still counted.
 */
export function dryRunClient(client: VelarviaClient): VelarviaClient {
  const skipped = async () => undefined as never;
  return {
    ...client,
    products: { ...client.products, update: skipped },
    customers: { ...client.customers, update: skipped },
    storage: { ...client.storage, set: skipped, delete: skipped },
  };
}
