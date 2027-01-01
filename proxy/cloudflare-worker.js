// Minimal CORS proxy for providers that block direct browser requests (for example NVIDIA NIM).
//
// Quick deploy (Cloudflare Workers):
//   1. Create a Worker at https://dash.cloudflare.com/ -> Workers & Pages -> Create.
//   2. Paste this file into the Worker editor and deploy.
//   3. Optional: set UPSTREAM_URL for another provider and ALLOWED_ORIGIN to your site origin.
//   4. In Depolish open Menu -> API Key, choose the provider, and paste the Worker URL
//      (for example https://your-worker.workers.dev) into "Proxy Base URL".
//
// The Worker forwards the caller's Authorization header to the upstream API and does not store keys.

export default {
  async fetch(request, env) {
    const upstreamBase = (env.UPSTREAM_URL || 'https://integrate.api.nvidia.com').replace(/\/+$/, '');
    const allowedOrigin = env.ALLOWED_ORIGIN || '*';
    const corsHeaders = {
      'Access-Control-Allow-Origin': allowedOrigin,
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type, x-api-key, anthropic-version, anthropic-dangerous-direct-browser-access',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin'
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const incoming = new URL(request.url);
    // Requests arrive as /v1/models, /v1/chat/completions, etc.
    const target = new URL(upstreamBase + incoming.pathname + incoming.search);
    const headers = new Headers(request.headers);
    headers.delete('host');
    headers.delete('origin');

    try {
      const upstreamRes = await fetch(target.toString(), {
        method: request.method,
        headers: headers,
        body: (request.method === 'GET' || request.method === 'HEAD') ? undefined : request.body
      });
      const outHeaders = new Headers(upstreamRes.headers);
      Object.keys(corsHeaders).forEach(function(key) {
        outHeaders.set(key, corsHeaders[key]);
      });
      return new Response(upstreamRes.body, {
        status: upstreamRes.status,
        statusText: upstreamRes.statusText,
        headers: outHeaders
      });
    } catch (err) {
      return new Response(JSON.stringify({
        error: { message: 'Proxy could not reach upstream: ' + (err && err.message ? err.message : String(err)) }
      }), {
        status: 502,
        headers: Object.assign({ 'Content-Type': 'application/json' }, corsHeaders)
      });
    }
  }
};
