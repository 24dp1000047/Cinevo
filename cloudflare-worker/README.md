# Cinevo TMDB Metadata & Image Edge Caching Worker

Deploys a lightweight Cloudflare Worker on your own account to edge-cache TMDB metadata (10 min) and poster/backdrop images (24 hr) **without requiring any secret key on Cloudflare**.

## Deploy

```bash
cd cloudflare-worker
npx wrangler deploy
```

You will receive a Worker URL like:
`https://cinevo-tmdb-proxy.<your-subdomain>.workers.dev`

## Wire to Cinevo Frontend

Add these optional environment variables in `frontend/.env.local` (or Cloudflare Pages build settings):

```env
NEXT_PUBLIC_TMDB_PROXY_URL=https://cinevo-tmdb-proxy.<your-subdomain>.workers.dev/tmdb
NEXT_PUBLIC_TMDB_IMAGE_PROXY_URL=https://cinevo-tmdb-proxy.<your-subdomain>.workers.dev/img
```

When set, Cinevo forwards requests through your Worker (passing `api_key` from the client). When unset, it calls TMDB directly.
