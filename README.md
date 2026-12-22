# my-parked-site

Minimal static parked site for `charlietracy.com`, deployed to Cloudflare Workers with Workers Static Assets.

## Repository Contents

```text
.
├── public/
│   ├── index.html     # Home page ("charlie tracy", centered black text on white)
│   ├── privacy.html   # Unlinked minimalist privacy policy served at /privacy
│   └── styles.css     # Shared layout and responsive typography styles
├── .gitignore
├── LICENSE
└── README.md
```

- `/` serves `public/index.html`.
- `/privacy` serves `public/privacy.html` (handled automatically by Workers Static Assets default `auto-trailing-slash` HTML handling). It is intentionally not linked from the home page.

## Deploying to Cloudflare

This site deploys directly as an assets-only Worker using the [Cloudflare CLI (`cf`)](https://developers.cloudflare.com/cf/) — no build step or Wrangler config required.

### Prerequisites

- Node.js 22.18+
- Cloudflare CLI (`cf` v1.0.0-rc.9 or later; older versions such as v0.15.x / beta.14 do not support deploying a static directory directly)

Install or upgrade `cf` and sign in:

```bash
npm install --global cf@latest
cf auth login
```

### Preview (Dry Run)

Validate the deployment locally without uploading:

```bash
cf deploy ./public --dry-run
```

### Deploy

Publish `public/` to Cloudflare Workers:

```bash
cf deploy ./public
```

*(If you don't want to install or upgrade `cf` globally, run `npx -y cf@latest deploy ./public` instead.)*

### Custom Domain

To serve the Worker on a custom domain (e.g., `charlietracy.com`):

1. Ensure the domain is an active zone in your Cloudflare account and has no conflicting `A`, `AAAA`, or `CNAME` records on that hostname.
2. In the Cloudflare dashboard, open **Workers & Pages** → select the Worker → **Settings** → **Domains & Routes** → **+ Add** → **Custom Domain**.
3. Enter the hostname and save. Cloudflare automatically creates the managed DNS record and provisions the SSL/TLS certificate.
