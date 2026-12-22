#!/usr/bin/env node
// Builds the deployable site: copies public/ to dist/ and injects analytics
// tags into every HTML file.
//
// Supported tags (each optional, resolved env var first, then site.config.json
// or the file given by SITE_CONFIG; set the env var to "" to disable):
//   - Google Analytics 4: GA4_MEASUREMENT_ID / "ga4MeasurementId" (G-XXXXXXXXXX)
//   - Google Tag Manager: GTM_CONTAINER_ID   / "gtmContainerId"   (GTM-XXXXXXX)
//
// Snippets replace the `<!-- GA4 -->` placeholder in <head>.
// If nothing is configured, the placeholder is removed and no tags load.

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

function resolveId(envVar, configValue, pattern, label) {
  const id = (process.env[envVar] ?? configValue ?? "").trim();
  if (id && !pattern.test(id)) {
    throw new Error(`Invalid ${label} "${id}" (expected format ${pattern.source})`);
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

function gtmSnippet(id) {
  // Matches the "Install manually" Google tag snippet shown in Tag Manager.
  return `<!-- Google tag (Tag Manager container) -->
    <script async src="https://www.googletagmanager.com/gtm.js?id=${id}"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag() { dataLayer.push(arguments); }
      gtag('js', new Date());
    </script>`;
}

async function htmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true });
  return entries
    .filter((e) => e.isFile() && e.name.endsWith(".html"))
    .map((e) => path.join(e.parentPath, e.name));
}

const config = await loadConfig();
const ga4Id = resolveId("GA4_MEASUREMENT_ID", config.ga4MeasurementId, /^G-[A-Z0-9]+$/, "GA4 measurement ID");
const gtmId = resolveId("GTM_CONTAINER_ID", config.gtmContainerId, /^GTM-[A-Z0-9]+$/, "GTM container ID");

const head = [gtmId && gtmSnippet(gtmId), ga4Id && ga4Snippet(ga4Id)].filter(Boolean).join("\n    ");

await rm(outDir, { recursive: true, force: true });
await cp(srcDir, outDir, { recursive: true });

for (const file of await htmlFiles(outDir)) {
  const html = await readFile(file, "utf8");
  await writeFile(file, html.replaceAll(PLACEHOLDER, head));
}

const tags = [gtmId && `GTM ${gtmId}`, ga4Id && `GA4 ${ga4Id}`].filter(Boolean);
console.log(
  `Built ${path.relative(root, outDir)}/ ` +
    (tags.length ? `with ${tags.join(" and ")}` : "without analytics (no tag IDs configured)"),
);
