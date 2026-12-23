# my-parked-site

Minimal static parked site template (defaulting to `gregtracy.com`), deployed to Cloudflare Workers with Workers Static Assets.

## Repository Contents

```text
.
├── public/
│   ├── index.html        # Home page ({{SITE_NAME}}, centered black text on white)
│   ├── privacy.html      # Unlinked minimalist privacy policy served at /privacy
│   └── styles.css        # Shared layout and responsive typography styles
├── scripts/
│   └── build.mjs         # Copies public/ to dist/ and injects siteName and analytics tags
├── site.config.json      # Per-site settings: site name, Worker name, domains, tag IDs
├── cloudflare.config.ts  # Cloudflare Worker config, read from site.config.json
├── package.json          # build / deploy scripts (no dependencies)
├── .gitignore
├── LICENSE
└── README.md
```

- `/` serves `index.html`.
- `/privacy` serves `privacy.html` (handled automatically by Workers Static Assets default `auto-trailing-slash` HTML handling). It is intentionally not linked from the home page.

## Configuration

All per-site settings live in `site.config.json`:

```json
{
  "siteName": "greg tracy",
  "workerName": "my-site",
  "domains": ["gregtracy.com"],
  "ga4MeasurementId": "G-CCMBWVYFVD"
}
```

| Key | Env override | Used by | Purpose |
|---|---|---|---|
| `siteName` | `SITE_NAME` | `scripts/build.mjs` | Display name injected into `{{SITE_NAME}}` in HTML titles and heading (**required**) |
| `workerName` | `WORKER_NAME` | `cloudflare.config.ts` | Cloudflare Worker to deploy to (**required**; the deploy fails without it so it never overwrites another site's Worker) |
| `domains` | `SITE_DOMAINS` (comma-separated) | `cloudflare.config.ts` | Custom domains attached to the Worker on deploy (set `SITE_DOMAINS=""` to omit) |
| `gtmContainerId` | `GTM_CONTAINER_ID` | `scripts/build.mjs` | Google tag for a Tag Manager container (`GTM-XXXXXXX`) |
| `ga4MeasurementId` | `GA4_MEASUREMENT_ID` | `scripts/build.mjs` | Google tag for a GA4 property (`G-XXXXXXXXXX`) |

Set `SITE_CONFIG=path/to/file.json` to use a different config file. Setting a tag env var to an empty string disables that tag.

Both `{{SITE_NAME}}` and analytics tags are injected at build time: source HTML in `public/` contains `{{SITE_NAME}}` and a `<!-- GA4 -->` placeholder in `<head>`, and `npm run build` writes `dist/` with the configured values in their place. If no tag IDs are configured, the `<!-- GA4 -->` placeholder is removed.

## Creating a New Site (Fork or Branch)

To spin up another parked domain from `main`:

1. Create a new branch or fork from `main`.
2. Edit `site.config.json` with the new site's `siteName`, unique `workerName`, `domains`, and optional `ga4MeasurementId` / `gtmContainerId`.
3. Preview with `npm run deploy:dry-run` and deploy with `npm run deploy`.

No HTML or config code changes are needed unless you want to customize the page markup or styles.

## Deploying to Cloudflare

This site deploys as an assets-only Worker using the [Cloudflare CLI (`cf`)](https://developers.cloudflare.com/cf/). The only build step is `scripts/build.mjs` (plain Node.js, no dependencies); no Wrangler config is required.

### Prerequisites

- Node.js 22.18+
- Cloudflare CLI (`cf` v1.0.0-rc.9 or later)

Install or upgrade `cf` and sign in:

```bash
npm install --global cf@latest
cf auth login
```

### Preview (Dry Run)

Build and validate the deployment locally without uploading:

```bash
npm run deploy:dry-run
cat .cloudflare/output/v1/workers/default/worker.config.json   # confirm Worker name and domains
```

### Deploy

Build and publish `dist/` to Cloudflare Workers:

```bash
npm run deploy
```

*(Equivalent to `npm run build && npx -y cf@latest deploy ./dist`.)*

### Custom Domain

Domains listed in `domains` are attached to the Worker automatically on deploy; Cloudflare creates the managed DNS record and SSL/TLS certificate. Each domain must be an active zone in the same Cloudflare account, with no conflicting `A`, `AAAA`, or `CNAME` records on that hostname.
