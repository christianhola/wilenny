// Vercel executes this file at build time with a Node-like global.
declare const process: { env: Record<string, string | undefined> };

// Dynamic Vercel config: production keeps pointing at the production backend,
// preview (and dev) deployments proxy to the preview backend so that
// /client-config and /auth/* (GitHub, Notion, X) come from the right place.
// Cookies stay first-party because the browser still talks to the same origin.
const PRODUCTION_API_URL = 'https://wilenny-production.up.railway.app';
const PREVIEW_API_URL =
  process.env.PREVIEW_API_URL ||
  'https://wilenny-preview-84a21fa0.up.railway.app';

const apiBaseUrl =
  process.env.VERCEL_ENV === 'production'
    ? PRODUCTION_API_URL
    : PREVIEW_API_URL;

const apiRewrites: { source: string; destination: string }[] = [
  { source: '/admin-panel/:path*', destination: `${apiBaseUrl}/admin-panel/:path*` },
  { source: '/admin/:path*', destination: `${apiBaseUrl}/admin/:path*` },
  { source: '/app/:path*', destination: `${apiBaseUrl}/app/:path*` },
  { source: '/catalog/:path*', destination: `${apiBaseUrl}/catalog/:path*` },
  { source: '/catalog', destination: `${apiBaseUrl}/catalog` },
  { source: '/user/:path*', destination: `${apiBaseUrl}/user/:path*` },
  {
    source: '/application-registration-claim/:path*',
    destination: `${apiBaseUrl}/application-registration-claim/:path*`,
  },
  { source: '/apps/:path*', destination: `${apiBaseUrl}/apps/:path*` },
  { source: '/auth/:path*', destination: `${apiBaseUrl}/auth/:path*` },
  { source: '/client-config', destination: `${apiBaseUrl}/client-config` },
  { source: '/cloudflare/:path*', destination: `${apiBaseUrl}/cloudflare/:path*` },
  { source: '/emailing/:path*', destination: `${apiBaseUrl}/emailing/:path*` },
  { source: '/file/:path*', destination: `${apiBaseUrl}/file/:path*` },
  { source: '/file-upload/:path*', destination: `${apiBaseUrl}/file-upload/:path*` },
  { source: '/files/:path*', destination: `${apiBaseUrl}/files/:path*` },
  { source: '/graphql', destination: `${apiBaseUrl}/graphql` },
  { source: '/healthz', destination: `${apiBaseUrl}/healthz` },
  { source: '/mcp-connectors/:path*', destination: `${apiBaseUrl}/mcp-connectors/:path*` },
  { source: '/mcp/:path*', destination: `${apiBaseUrl}/mcp/:path*` },
  { source: '/metadata', destination: `${apiBaseUrl}/metadata` },
  { source: '/oauth/:path*', destination: `${apiBaseUrl}/oauth/:path*` },
  { source: '/open-api/:path*', destination: `${apiBaseUrl}/open-api/:path*` },
  { source: '/public-assets/:path*', destination: `${apiBaseUrl}/public-assets/:path*` },
  { source: '/rest/:path*', destination: `${apiBaseUrl}/rest/:path*` },
  { source: '/s/:path*', destination: `${apiBaseUrl}/s/:path*` },
  { source: '/webhooks/:path*', destination: `${apiBaseUrl}/webhooks/:path*` },
  { source: '/wilenny-api-keys/:path*', destination: `${apiBaseUrl}/wilenny-api-keys/:path*` },
  { source: '/.well-known/:path*', destination: `${apiBaseUrl}/.well-known/:path*` },
];

export const config = {
  rewrites: [...apiRewrites, { source: '/(.*)', destination: '/index.html' }],
};