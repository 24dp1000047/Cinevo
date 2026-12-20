const TMDB_API_ORIGIN = 'https://api.themoviedb.org/3';

function corsHeaders(env) {
  return {
    'Access-Control-Allow-Origin': env?.ALLOWED_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
  };
}

export async function onRequestOptions({ env }) {
  return new Response(null, { status: 204, headers: corsHeaders(env) });
}

export async function onRequestGet({ request, env, params }) {
  const pathParts = Array.isArray(params.path) ? params.path : params.path ? [params.path] : [];
  const apiPath = pathParts.join('/');

  if (!apiPath || apiPath.includes('..') || !/^[a-zA-Z0-9/_-]+$/.test(apiPath)) {
    return new Response(JSON.stringify({ error: 'Invalid TMDB path' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders(env) },
    });
  }

  const incomingUrl = new URL(request.url);
  const targetUrl = new URL(`${TMDB_API_ORIGIN}/${apiPath}`);
  incomingUrl.searchParams.forEach((value, key) => {
    targetUrl.searchParams.set(key, value);
  });

  // Optional Worker secret; otherwise forwards the client's api_key query param
  if (env?.TMDB_API_KEY) {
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
      ...corsHeaders(env),
    },
  });
}
