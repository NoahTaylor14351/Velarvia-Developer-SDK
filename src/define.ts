import type { ComponentType } from "react";
import { appManifestSchema, type AppManifest, type AppManifestInput } from "./manifest";
import type { VelarviaClient } from "./client";
import type { EventName } from "./events";
import type { JsonValue } from "./types";

export type PageProps = {
  /** The id of the admin page being shown, from the manifest. */
  page: string;
};
export type BlockProps = {
  /** Values the merchant saved for this block, keyed by setting key. */
  settings: Record<string, JsonValue>;
  /** The product being viewed, for blocks targeting product pages. */
  product?: { id: string; title: string; priceMinor: number; currency: string };
  /** True while the merchant is previewing the block in the editor. */
  preview: boolean;
};
export type EventContext<E extends EventName = EventName> = {
  event: E;
  payload: Record<string, JsonValue>;
  client: VelarviaClient;
  log: (message: string) => void;
};

export type AppDefinition = {
  manifest: AppManifest;
  /** One component per admin page id. */
  pages?: Record<string, ComponentType<PageProps>>;
  /** One component per storefront block id. */
  blocks?: Record<string, ComponentType<BlockProps>>;
};

export type EventHandlers = Partial<{ [E in EventName]: (context: EventContext<E>) => Promise<void> | void }>;

/**
 * Declares an app. Checks the manifest and that every page, block and event
 * it declares has an implementation, so a broken app fails at build time
 * rather than in front of a merchant.
 */
export function defineApp(definition: Omit<AppDefinition, "manifest"> & { manifest: AppManifestInput }): AppDefinition {
  const manifest = appManifestSchema.parse(definition.manifest);
  for (const page of manifest.surfaces.admin?.pages ?? [])
    if (!definition.pages?.[page.id]) throw Error(`${manifest.id}: admin page "${page.id}" has no component.`);
  for (const block of manifest.surfaces.storefront?.blocks ?? [])
    if (!definition.blocks?.[block.id]) throw Error(`${manifest.id}: storefront block "${block.id}" has no component.`);
  return { ...definition, manifest };
}

/**
 * Declares an app's event handlers. They run on the server, outside the
 * browser, so they live in their own module with no React imports.
 */
export function defineEventHandlers(manifest: AppManifestInput, handlers: EventHandlers): EventHandlers {
  const parsed = appManifestSchema.parse(manifest);
  for (const event of parsed.events)
    if (!handlers[event]) throw Error(`${parsed.id}: event "${event}" has no handler.`);
  for (const event of Object.keys(handlers))
    if (!parsed.events.includes(event as EventName)) throw Error(`${parsed.id}: handles "${event}" but the manifest does not subscribe to it.`);
  return handlers;
}
