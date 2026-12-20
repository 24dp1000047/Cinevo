/**
 * Cinevo TMDB Metadata & Image Edge Caching Proxy (Cloudflare Worker)
 *
 * Routes:
 *   GET /health                  -> Health check JSON
 *   GET /tmdb/<tmdb-path>?...    -> Proxies read-only TMDB v3 API with server-side TMDB_API_KEY & 10m edge cache
 *   GET /img/<size>/<filename>   -> Proxies TMDB poster/backdrop images with 24h edge cache
 */

const TMDB_API_ORIGIN = 'https://api.themoviedb.org/3';
const TMDB_IMG_ORIGIN = 'https://image.tmdb.org/t/p';
const ALLOWED_IMAGE_SIZES = new Set(['w92', 'w154', 'w185', 'w342', 'w500', 'w780', 'original']);

function getCorsHeaders(env) {
  const origin = env.ALLOWED_ORIGIN || '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
  };
}

function jsonResponse(data, status, env, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...getCorsHeaders(env),
      ...extraHeaders,
    },
  });
}

export default {
  async fetch(request, env) {
    const corsHeaders = getCorsHeaders(env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== 'GET') {
      return jsonResponse({ error: 'Method not allowed' }, 405, env);
    }

    const url = new URL(request.url);
    const pathname = url.pathname;

    if (pathname === '/health' || pathname === '/') {
      return jsonResponse({ status: 'ok', service: 'cinevo-tmdb-proxy' }, 200, env);
    }

    // 1. TMDB v3 API metadata caching proxy: /tmdb/<path>
    if (pathname.startsWith('/tmdb/')) {
      const apiPath = pathname.slice('/tmdb/'.length);
      if (!apiPath || apiPath.includes('..') || !/^[a-zA-Z0-9/_-]+$/.test(apiPath)) {
        return jsonResponse({ error: 'Invalid TMDB path' }, 400, env);
      }

      const targetUrl = new URL(`${TMDB_API_ORIGIN}/${apiPath}`);
      url.searchParams.forEach((value, key) => {
        targetUrl.searchParams.set(key, value);
      });
      // Use Worker secret only if optionally configured; otherwise forward client's api_key
      if (env.TMDB_API_KEY) {
        targetUrl.searchParams.set('api_key', env.TMDB_API_KEY);
      }

      const upstream = await fetch(targetUrl.toString(), {
        headers: { Accept: 'application/json' },
        cf: { cacheTtl: 600, cacheEverything: true },
      });

      const body = await upstream.text();
      return new Response(body, {
        status: upstream.status,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': upstream.ok ? 'public, max-age=600' : 'no-store',
          ...corsHeaders,
        },
      });
    }

    // 2. TMDB image edge caching proxy: /img/<size>/<filename>
    if (pathname.startsWith('/img/')) {
      const rest = pathname.slice('/img/'.length);
      const slashIdx = rest.indexOf('/');
      if (slashIdx <= 0) {
        return jsonResponse({ error: 'Invalid image path' }, 400, env);
      }
      const size = rest.slice(0, slashIdx);
      const file = rest.slice(slashIdx + 1);
      if (!ALLOWED_IMAGE_SIZES.has(size) || !/^[a-zA-Z0-9._-]+$/.test(file) || file.includes('..')) {
        return jsonResponse({ error: 'Invalid image size or filename' }, 400, env);
      }

      const imgUrl = `${TMDB_IMG_ORIGIN}/${size}/${file}`;
      const upstream = await fetch(imgUrl, {
        cf: { cacheTtl: 86400, cacheEverything: true },
      });

      if (!upstream.ok) {
        return jsonResponse({ error: 'Image not found' }, upstream.status, env);
      }

      return new Response(upstream.body, {
        status: 200,
        headers: {
          'Content-Type': upstream.headers.get('Content-Type') || 'image/jpeg',
          'Cache-Control': 'public, max-age=86400',
          ...corsHeaders,
        },
      });
    }

    return jsonResponse({ error: 'Not found' }, 404, env);
  },
};
