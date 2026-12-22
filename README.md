# my-parked-site

Minimal static parked site for `charlietracy.com`, deployed to Cloudflare Workers with Workers Static Assets.

## Repository Contents

```text
.
├── public/
│   ├── index.html     # Home page ("charlie tracy", centered black text on white)
│   ├── privacy.html   # Unlinked minimalist privacy policy served at /privacy
│   └── styles.css     # Shared layout and responsive typography styles
├── scripts/
│   └── build.mjs      # Copies public/ to dist/ and injects the GA4 tag
├── site.config.json   # Per-site build settings (GA4 measurement ID)
├── package.json       # build / deploy scripts (no dependencies)
├── .gitignore
├── LICENSE
└── README.md
```

- `/` serves `index.html`.
- `/privacy` serves `privacy.html` (handled automatically by Workers Static Assets default `auto-trailing-slash` HTML handling). It is intentionally not linked from the home page.

## Configuration

Google Analytics is injected at build time. Source HTML in `public/` contains a `<!-- GA4 -->` placeholder; `npm run build` writes `dist/` with the full gtag snippet in its place.

The GA4 measurement ID is resolved in this order:

1. `GA4_MEASUREMENT_ID` environment variable (set it to an empty string to build without analytics)
2. `ga4MeasurementId` in `site.config.json` (override the file path with `SITE_CONFIG=path/to/file.json`)

If neither is set, the placeholder is removed and no analytics load. IDs must match `G-XXXXXXXXXX`.

```bash
npm run build                                   # uses site.config.json
GA4_MEASUREMENT_ID=G-ABC123XYZ9 npm run build   # override at build/deploy time
```

## Deploying to Cloudflare

This site deploys as an assets-only Worker using the [Cloudflare CLI (`cf`)](https://developers.cloudflare.com/cf/). The only build step is `scripts/build.mjs` (plain Node.js, no dependencies); no Wrangler config is required.

### Prerequisites

- Node.js 22.18+
- Cloudflare CLI (`cf` v1.0.0-rc.9 or later; older versions such as v0.15.x / beta.14 do not support deploying a static directory directly)

Install or upgrade `cf` and sign in:

```bash
npm install --global cf@latest
cf auth login
```

### Preview (Dry Run)

Build and validate the deployment locally without uploading:

```bash
npm run deploy:dry-run
```

### Deploy

Build and publish `dist/` to Cloudflare Workers:

```bash
npm run deploy
```

*(Equivalent to `npm run build && npx -y cf@latest deploy ./dist`.)*

### Custom Domain

To serve the Worker on a custom domain (e.g., `charlietracy.com`):

1. Ensure the domain is an active zone in your Cloudflare account and has no conflicting `A`, `AAAA`, or `CNAME` records on that hostname.
2. In the Cloudflare dashboard, open **Workers & Pages** → select the Worker → **Settings** → **Domains & Routes** → **+ Add** → **Custom Domain**.
3. Enter the hostname and save. Cloudflare automatically creates the managed DNS record and provisions the SSL/TLS certificate.
