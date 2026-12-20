const TMDB_IMG_ORIGIN = 'https://image.tmdb.org/t/p';
const ALLOWED_SIZES = new Set(['w92', 'w154', 'w185', 'w342', 'w500', 'w780', 'original']);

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

export async function onRequestGet({ env, params }) {
  const pathParts = Array.isArray(params.path) ? params.path : params.path ? [params.path] : [];
  if (pathParts.length < 2) {
    return new Response(JSON.stringify({ error: 'Invalid image path' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders(env) },
    });
  }

  const size = pathParts[0];
  const file = pathParts.slice(1).join('/');

  if (!ALLOWED_SIZES.has(size) || !/^[a-zA-Z0-9._-]+$/.test(file) || file.includes('..')) {
    return new Response(JSON.stringify({ error: 'Invalid image size or filename' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders(env) },
    });
  }

  const upstream = await fetch(`${TMDB_IMG_ORIGIN}/${size}/${file}`, {
    cf: { cacheTtl: 86400, cacheEverything: true },
  });

  if (!upstream.ok) {
    return new Response(JSON.stringify({ error: 'Image not found' }), {
      status: upstream.status,
      headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders(env) },
    });
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': upstream.headers.get('Content-Type') || 'image/jpeg',
      'Cache-Control': 'public, max-age=86400',
      ...corsHeaders(env),
    },
  });
}
