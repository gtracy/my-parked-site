// Cloudflare Worker configuration, driven by site.config.json so each site
// branch deploys to its own Worker and custom domain(s).
//
// Overrides (process environment): SITE_CONFIG (path to config file),
// WORKER_NAME, SITE_DOMAINS (comma-separated).
import { readFileSync } from "node:fs";
import type { CloudflareConfig } from "cf/config";

const site = JSON.parse(readFileSync(process.env.SITE_CONFIG ?? "site.config.json", "utf8"));

const name = (process.env.WORKER_NAME ?? site.workerName ?? "").trim();
if (!name) {
  // Fail loudly instead of letting cf fall back to the directory name, which
  // would overwrite another site's Worker.
  throw new Error("workerName is not set in site.config.json (or WORKER_NAME)");
}

const domains: string[] =
  process.env.SITE_DOMAINS !== undefined
    ? process.env.SITE_DOMAINS.split(",").map((d) => d.trim()).filter(Boolean)
    : (site.domains ?? []);

export default {
  worker: {
    name,
    compatibilityDate: "2026-12-17",
    domains,
  },
} satisfies CloudflareConfig;
