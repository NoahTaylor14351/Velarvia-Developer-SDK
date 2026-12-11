#!/usr/bin/env node
// Builds velarvia-app.json from an app folder:
//   manifest.json (required), index.html, app.js, styles.css, flows.json (optional).
// Usage: npm run bundle -- examples/low-stock
// Then check it with validateBundle() or upload it under Apps → Custom apps.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const dir = resolve(process.argv[2] ?? ".");
const read = (file) => (existsSync(join(dir, file)) ? readFileSync(join(dir, file), "utf8") : "");
if (!existsSync(join(dir, "manifest.json"))) {
  console.error(`No manifest.json in ${dir}`);
  process.exit(1);
}
const bundle = {
  format: "velarvia-app@1",
  manifest: JSON.parse(read("manifest.json")),
  html: read("index.html"),
  script: read("app.js"),
  css: read("styles.css"),
  flows: read("flows.json") ? JSON.parse(read("flows.json")) : [],
};
const text = JSON.stringify(bundle, null, 2) + "\n";
const bytes = Buffer.byteLength(text);
if (bytes > 1_000_000) {
  console.error(`The bundle is ${bytes.toLocaleString("en-GB")} bytes. Stores accept up to 1,000,000.`);
  process.exit(1);
}
writeFileSync(join(dir, "velarvia-app.json"), text);
console.log(`Wrote ${join(dir, "velarvia-app.json")} (${bytes.toLocaleString("en-GB")} bytes)`);
