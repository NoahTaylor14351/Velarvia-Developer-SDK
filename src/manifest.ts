import { z } from "zod";
import { scopeNames, type Scope } from "./scopes";
import { eventNames } from "./events";

/** App Store categories. Every app, first-party or not, belongs to one. */
export const appCategories = [
  "Finding products",
  "Selling products",
  "Orders and shipping",
  "Store design",
  "Marketing and conversion",
  "Customer support",
  "Finance and payments",
  "Store management",
] as const;
export type AppCategory = (typeof appCategories)[number];

const id = z
  .string()
  .min(3)
  .max(48)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens.");
const text = (max: number) => z.string().trim().min(1).max(max);

/** One setting a merchant fills in. Used by app settings and storefront blocks. */
export const settingFieldSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("text"), key: id, label: text(80), help: text(200).optional(), default: z.string().max(500).optional(), maxLength: z.number().int().min(1).max(2000).optional() }),
  z.object({ type: z.literal("number"), key: id, label: text(80), help: text(200).optional(), default: z.number().optional(), min: z.number().optional(), max: z.number().optional(), step: z.number().positive().optional() }),
  z.object({ type: z.literal("toggle"), key: id, label: text(80), help: text(200).optional(), default: z.boolean().optional() }),
  z.object({ type: z.literal("select"), key: id, label: text(80), help: text(200).optional(), options: z.array(z.object({ value: text(60), label: text(80) })).min(1).max(40), default: z.string().optional() }),
  z.object({ type: z.literal("colour"), key: id, label: text(80), help: text(200).optional(), default: z.string().regex(/^#[0-9a-f]{6}$/i).optional() }),
]);
export type SettingField = z.infer<typeof settingFieldSchema>;

export const blockTargets = ["product", "cart", "home", "any"] as const;

export const appManifestSchema = z
  .object({
    /** Stable identifier. Becomes part of the app's URL; never change it after publishing. */
    id,
    name: text(48),
    /** Semantic version, e.g. 1.4.0. */
    version: z.string().regex(/^\d+\.\d+\.\d+$/, "Use a version like 1.0.0."),
    publisher: text(60),
    category: z.enum(appCategories),
    /** One line shown on App Store cards. */
    tagline: text(120),
    /** Longer description for the listing page. Plain text; blank lines start paragraphs. */
    description: text(4000),
    /** Up to six short highlights shown on the listing. */
    highlights: z.array(text(140)).max(6).default([]),
    pricing: z
      .object({
        model: z.enum(["included", "free", "paid", "provider"]),
        note: text(160).optional(),
      })
      .default({ model: "free" }),
    icon: z
      .object({
        /** Two letters or a short word drawn on the app mark. */
        glyph: text(3),
        colour: z.string().regex(/^#[0-9a-f]{6}$/i),
      })
      .optional(),
    scopes: z.array(z.enum(scopeNames as [Scope, ...Scope[]])).max(scopeNames.length).default([]),
    surfaces: z
      .object({
        /** Pages shown inside the merchant dashboard. Leave out for a headless app. */
        admin: z
          .object({
            pages: z.array(z.object({ id, title: text(40) })).min(1).max(12),
          })
          .optional(),
        /** Blocks merchants can place on their storefront. */
        storefront: z
          .object({
            blocks: z
              .array(
                z.object({
                  id,
                  name: text(48),
                  target: z.enum(blockTargets),
                  settings: z.array(settingFieldSchema).max(20).default([]),
                }),
              )
              .min(1)
              .max(12),
          })
          .optional(),
      })
      .default({}),
    /** Store events the app reacts to. */
    events: z.array(z.enum(eventNames)).max(eventNames.length).default([]),
    /** App-wide settings form, shown on the app's Settings tab. */
    settings: z.array(settingFieldSchema).max(30).default([]),
    support: z
      .object({
        email: z.email().optional(),
        url: z.url().optional(),
      })
      .default({}),
  })
  .superRefine((manifest, ctx) => {
    const keys = new Set<string>();
    for (const field of manifest.settings) {
      if (keys.has(field.key)) ctx.addIssue({ code: "custom", path: ["settings"], message: `Setting ${field.key} is declared twice.` });
      keys.add(field.key);
    }
    if (!manifest.surfaces.admin && !manifest.surfaces.storefront && manifest.events.length === 0)
      ctx.addIssue({ code: "custom", path: ["surfaces"], message: "An app needs an admin page, a storefront block or at least one event." });
    for (const page of manifest.surfaces.admin?.pages ?? [])
      if (page.id === "settings" || page.id === "activity")
        ctx.addIssue({ code: "custom", path: ["surfaces", "admin", "pages"], message: `The page id "${page.id}" is reserved for the tab the host adds.` });
    if (manifest.settings.length && !manifest.scopes.includes("app_storage"))
      ctx.addIssue({ code: "custom", path: ["scopes"], message: "Apps with settings need the app_storage scope." });
  });

export type AppManifest = z.infer<typeof appManifestSchema>;
export type AppManifestInput = z.input<typeof appManifestSchema>;

/** Validates a manifest and returns readable problems instead of throwing. */
export function validateManifest(input: unknown) {
  const parsed = appManifestSchema.safeParse(input);
  if (parsed.success) return { ok: true as const, manifest: parsed.data };
  return {
    ok: false as const,
    problems: parsed.error.issues.map((issue) => `${issue.path.join(".") || "manifest"}: ${issue.message}`),
  };
}
