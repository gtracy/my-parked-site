#!/usr/bin/env node
// Builds the deployable site: copies public/ to dist/ and injects the
// Google Analytics (GA4) tag into every HTML file at the `<!-- GA4 -->`
// placeholder.
//
// The GA4 measurement ID is resolved in this order:
//   1. GA4_MEASUREMENT_ID environment variable (set to "" to disable)
//   2. "ga4MeasurementId" in site.config.json (or the file given by SITE_CONFIG)
// If no ID is configured, the placeholder is removed and no analytics load.

import { cp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(root, "public");
const outDir = path.join(root, "dist");
const configPath = path.resolve(root, process.env.SITE_CONFIG ?? "site.config.json");
const PLACEHOLDER = "<!-- GA4 -->";

async function loadConfig() {
  if (!existsSync(configPath)) return {};
  return JSON.parse(await readFile(configPath, "utf8"));
}

function resolveGa4Id(config) {
  const id = (process.env.GA4_MEASUREMENT_ID ?? config.ga4MeasurementId ?? "").trim();
  if (id && !/^G-[A-Z0-9]+$/.test(id)) {
    throw new Error(`Invalid GA4 measurement ID "${id}" (expected format G-XXXXXXXXXX)`);
  }
  return id;
}

function ga4Snippet(id) {
  return `<!-- Google tag (gtag.js) -->
    <script async src="https://www.googletagmanager.com/gtag/js?id=${id}"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag() { dataLayer.push(arguments); }
      gtag('js', new Date());
      gtag('config', '${id}');
    </script>`;
}

async function htmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true });
  return entries
    .filter((e) => e.isFile() && e.name.endsWith(".html"))
    .map((e) => path.join(e.parentPath, e.name));
}

const ga4Id = resolveGa4Id(await loadConfig());
const replacement = ga4Id ? ga4Snippet(ga4Id) : "";

await rm(outDir, { recursive: true, force: true });
await cp(srcDir, outDir, { recursive: true });

for (const file of await htmlFiles(outDir)) {
  const html = await readFile(file, "utf8");
  await writeFile(file, html.replaceAll(PLACEHOLDER, replacement));
}

console.log(
  `Built ${path.relative(root, outDir)}/ ` +
    (ga4Id ? `with GA4 ID ${ga4Id}` : "without Google Analytics (no GA4 ID configured)"),
);
