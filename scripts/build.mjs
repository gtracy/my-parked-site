#!/usr/bin/env node
// Builds the deployable site: copies public/ to dist/, injects the configured
// site name into {{SITE_NAME}}, and injects analytics tags into <!-- GA4 -->
// in every HTML file.
//
// All settings resolve from environment variables first, then site.config.json
// (or the file given by SITE_CONFIG):
//   - Site name (required): SITE_NAME          / "siteName"
//   - Google Analytics 4:   GA4_MEASUREMENT_ID / "ga4MeasurementId" (G-XXXXXXXXXX)
//   - Google Tag Manager:   GTM_CONTAINER_ID   / "gtmContainerId"   (GTM-XXXXXXX)
//
// Set a tag env var to "" to disable that tag. If no tag IDs are configured,
// the `<!-- GA4 -->` placeholder is removed and no tags load.

import { cp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(root, "public");
const outDir = path.join(root, "dist");
const configPath = path.resolve(root, process.env.SITE_CONFIG ?? "site.config.json");
const SITE_NAME_PLACEHOLDER = "{{SITE_NAME}}";
const ANALYTICS_PLACEHOLDER = "<!-- GA4 -->";

async function loadConfig() {
  if (!existsSync(configPath)) return {};
  return JSON.parse(await readFile(configPath, "utf8"));
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function resolveSiteName(config) {
  const name = (process.env.SITE_NAME ?? config.siteName ?? "").trim();
  if (!name) {
    throw new Error("siteName is not set in site.config.json (or SITE_NAME)");
  }
  return name;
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
const siteName = resolveSiteName(config);
const escapedSiteName = escapeHtml(siteName);
const ga4Id = resolveId("GA4_MEASUREMENT_ID", config.ga4MeasurementId, /^G-[A-Z0-9]+$/, "GA4 measurement ID");
const gtmId = resolveId("GTM_CONTAINER_ID", config.gtmContainerId, /^GTM-[A-Z0-9]+$/, "GTM container ID");

const head = [gtmId && gtmSnippet(gtmId), ga4Id && ga4Snippet(ga4Id)].filter(Boolean).join("\n    ");

await rm(outDir, { recursive: true, force: true });
await cp(srcDir, outDir, { recursive: true });

for (const file of await htmlFiles(outDir)) {
  const html = await readFile(file, "utf8");
  await writeFile(
    file,
    html
      .replaceAll(SITE_NAME_PLACEHOLDER, escapedSiteName)
      .replaceAll(ANALYTICS_PLACEHOLDER, head),
  );
}

const tags = [gtmId && `GTM ${gtmId}`, ga4Id && `GA4 ${ga4Id}`].filter(Boolean);
console.log(
  `Built ${path.relative(root, outDir)}/ for "${siteName}" ` +
    (tags.length ? `with ${tags.join(" and ")}` : "without analytics (no tag IDs configured)"),
);
