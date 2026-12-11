import { z } from "zod";
import { appManifestSchema, type AppManifest } from "./manifest";
import { flowSchema, flowScopes, type Flow } from "./flows";

/**
 * A custom app bundle: the file a developer downloads from the sandbox (or
 * writes by hand) and a merchant uploads to their store. One JSON document,
 * at most 1 MB, holding the manifest, the admin interface and any flows.
 *
 * These are the same checks a store runs on upload, so a bundle that passes
 * here will not be refused for its shape. A store also refuses ids that
 * belong to Velarvia's own apps.
 */
export const bundleFormat = "velarvia-app@1";
export const maxBundleBytes = 1_000_000;

export const bundleSchema = z.object({
  format: z.literal(bundleFormat),
  manifest: z.unknown(),
  html: z.string().max(300_000).default(""),
  script: z.string().max(600_000).default(""),
  css: z.string().max(200_000).default(""),
  flows: z.array(z.unknown()).max(20).default([]),
}).strict();

export type AppBundle = { format: typeof bundleFormat; manifest: AppManifest; html: string; script: string; css: string; flows: Flow[] };

export function validateBundle(raw: unknown): { ok: true; bundle: AppBundle } | { ok: false; error: string } {
  const shape = bundleSchema.safeParse(raw);
  if (!shape.success) {
    const issue = shape.error.issues[0];
    return { ok: false, error: issue.path.length ? `${issue.path.join(".")}: ${issue.message}` : `This is not a Velarvia app bundle. Its format must be "${bundleFormat}".` };
  }
  const manifest = appManifestSchema.safeParse(shape.data.manifest);
  if (!manifest.success) {
    const issue = manifest.error.issues[0];
    return { ok: false, error: `Manifest ${issue.path.join(".") || ""}: ${issue.message}`.replace(" :", ":") };
  }
  if (manifest.data.publisher.trim().toLowerCase() === "velarvia")
    return { ok: false, error: "The publisher name Velarvia is reserved. Use your own." };
  if (manifest.data.surfaces.storefront?.blocks?.length)
    return { ok: false, error: "Storefront blocks are not available to custom apps yet. Remove them from the manifest." };
  const hasPages = Boolean(manifest.data.surfaces.admin?.pages.length);
  if (hasPages && !shape.data.script.trim() && !shape.data.html.trim())
    return { ok: false, error: "The manifest declares admin pages, but the bundle has no html or script to show them." };
  const flows: Flow[] = [];
  for (const [index, entry] of shape.data.flows.entries()) {
    const flow = flowSchema.safeParse(entry);
    if (!flow.success) return { ok: false, error: `Flow ${index + 1}: ${flow.error.issues[0].message}` };
    const missing = flowScopes(flow.data).filter((scope) => !manifest.data.scopes.includes(scope));
    if (missing.length) return { ok: false, error: `Flow “${flow.data.name}” needs ${missing.join(", ")}, which the manifest does not request.` };
    flows.push(flow.data);
  }
  if (manifest.data.events.length && !flows.length)
    return { ok: false, error: "Custom apps handle events with flows. Add a flow for each event, or remove the events from the manifest." };
  return { ok: true, bundle: { format: bundleFormat, manifest: manifest.data, html: shape.data.html, script: shape.data.script, css: shape.data.css, flows } };
}
