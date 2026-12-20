declare const process: { env: Record<string, string | undefined> };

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
  {
    source: '/application-registration-claim/:path*',
    destination: `${apiBaseUrl}/application-registration-claim/:path*`,
  },
  { source: '/apps/:path*', destination: `${apiBaseUrl}/apps/:path*` },
  { source: '/auth/:path*', destination: `${apiBaseUrl}/auth/:path*` },
  { source: '/catalog/:path*', destination: `${apiBaseUrl}/catalog/:path*` },
  { source: '/catalog', destination: `${apiBaseUrl}/catalog` },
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
  { source: '/user/:path*', destination: `${apiBaseUrl}/user/:path*` },
  { source: '/webhooks/:path*', destination: `${apiBaseUrl}/webhooks/:path*` },
  { source: '/wilenny-api-keys/:path*', destination: `${apiBaseUrl}/wilenny-api-keys/:path*` },
  { source: '/.well-known/:path*', destination: `${apiBaseUrl}/.well-known/:path*` },
];

export const config = {
  framework: 'vite',
  installCommand:
    'cd ../.. && node .yarn/releases/yarn-4.18.1.cjs install --immutable --mode=skip-build',
  buildCommand:
    'cd ../.. && node .yarn/releases/yarn-4.18.1.cjs nx run-many -t build -p twenty-shared twenty-ui twenty-front-component-renderer twenty-client-sdk twenty-front',
  outputDirectory: 'build',
  rewrites: [...apiRewrites, { source: '/(.*)', destination: '/index.html' }],
};
