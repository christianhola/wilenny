import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

export const buildMcpConnectorRedirectUri = (
  twentyConfigService: TwentyConfigService,
): string => {
  const serverUrl = (
    twentyConfigService.get('SERVER_URL') ?? ''
  ).replace(/\/+$/, '');

  return `${serverUrl}/api/mcp/oauth/callback`;
};

export const buildMcpConnectorFrontRedirect = (
  twentyConfigService: TwentyConfigService,
  {
    appId,
    connected,
    origin,
  }: {
    appId: string;
    connected: boolean;
    origin?: string;
  },
): string => {
  const base = (
    origin ??
    twentyConfigService.get('FRONTEND_URL') ??
    ''
  ).replace(/\/+$/, '');
  const params = new URLSearchParams({
    tab: 'mcp',
    mcpConnector: appId,
    status: connected ? 'connected' : 'error',
  });

  return `${base}/settings/ai?${params.toString()}`;
};

// Only allow the production frontend origin and Vercel preview origins so
// the OAuth callback cannot be turned into an open redirect.
export const resolveMcpConnectorReturnTo = (
  twentyConfigService: TwentyConfigService,
  value: string | string[] | undefined,
): string | undefined => {
  if (Array.isArray(value)) {
    value = value[0];
  }

  if (typeof value !== 'string' || value.trim() === '') {
    return undefined;
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return undefined;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return undefined;
  }

  const productionOrigin = normalizeOrigin(
    twentyConfigService.get('FRONTEND_URL'),
  );

  if (productionOrigin && url.origin === productionOrigin) {
    return url.origin;
  }

  // Vercel preview deployments: *.vercel.app (and localhost for dev).
  const hostname = url.hostname.toLowerCase();
  if (hostname.endsWith('.vercel.app') || hostname === 'localhost') {
    return url.origin;
  }

  return undefined;
};

const normalizeOrigin = (value: unknown): string | undefined => {
  if (typeof value !== 'string' || value.trim() === '') {
    return undefined;
  }

  try {
    return new URL(value).origin;
  } catch {
    return undefined;
  }
};
