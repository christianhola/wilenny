import { REACT_APP_SERVER_BASE_URL } from '~/config';

import { SESSION_COOKIE_OPT_IN_HEADER_NAME } from 'twenty-shared/constants';

import {
  MCP_CATALOG,
  isMcpCatalogIdConnectable,
  type McpCatalogEntry,
} from '@/settings/mcp/constants/McpCatalog';

const baseUrl = () => REACT_APP_SERVER_BASE_URL.replace(/\/+$/, '');

// The server only honours (and issues) the session cookie on requests that
// opt in explicitly; Apollo sends this header on every GraphQL call.
const SESSION_HEADERS: Record<string, string> = {
  [SESSION_COOKIE_OPT_IN_HEADER_NAME]: '1',
};

export const buildMcpConnectorsUrl = (path = ''): string =>
  `${baseUrl()}/mcp-connectors${path}`;

export type McpConnectorServerState = {
  appId: string;
  connectedAt: string;
  grantedScopes: string[] | null;
  providerAccountId: string | null;
};

// Apps with real per-user OAuth on the server. Anything else keeps the
// local-only behaviour (marked connected in this browser) so the catalog
// never offers a fake OAuth round trip.
export const isMcpCatalogEntryConnectable = (entry: McpCatalogEntry): boolean =>
  isMcpCatalogIdConnectable(entry.id) &&
  MCP_CATALOG.some((candidate) => candidate.id === entry.id);

export class McpConnectorStartError extends Error {
  readonly appId: string;

  constructor(message: string, appId: string) {
    super(message);
    this.name = 'McpConnectorStartError';
    this.appId = appId;
  }
}

const readErrorMessage = async (
  response: Response,
  fallback = 'No se pudo iniciar la conexión.',
): Promise<string> => {
  try {
    const body = (await response.json()) as {
      error?: string;
      message?: string;
      messages?: string[];
      errors?: { message?: string }[];
    };

    // Server errors carry the human-readable text in `messages[0]` (or
    // `message`); `error` is only the class name ("Error", "ForbiddenException").
    return (
      body.messages?.[0] ??
      body.message ??
      body.errors?.[0]?.message ??
      body.error ??
      fallback
    );
  } catch {
    return fallback;
  }
};

// Single entry point for connecting a catalog client. For apps with a real
// connector it asks the server for the OAuth authorization URL (the server
// issues a signed, expiring state bound to this user) and leaves this tab
// to the provider; the callback returns to Settings > AI > MCP with
// ?mcpConnector=<appId>&status=connected. Apps without a server connector
// resolve immediately and stay local-only.
export const connectMcpCatalogEntry = async (
  entry: McpCatalogEntry,
): Promise<{ mode: 'oauth' | 'local' }> => {
  if (!isMcpCatalogEntryConnectable(entry)) {
    return { mode: 'local' };
  }

  let response: Response;

  try {
    response = await fetch(
      buildMcpConnectorsUrl(
        `/${entry.id}/start?returnTo=${encodeURIComponent(window.location.origin)}`,
      ),
      {
        credentials: 'include',
        headers: SESSION_HEADERS,
      },
    );
  } catch {
    throw new McpConnectorStartError(
      'No se pudo contactar el servidor de conexiones.',
      entry.id,
    );
  }

  if (!response.ok) {
    throw new McpConnectorStartError(
      await readErrorMessage(response),
      entry.id,
    );
  }

  const { authorizationUrl } = (await response.json()) as {
    authorizationUrl?: string;
  };

  if (!authorizationUrl) {
    throw new McpConnectorStartError(
      'El servidor no devolvió la dirección de autorización.',
      entry.id,
    );
  }

  window.location.href = authorizationUrl;

  return { mode: 'oauth' };
};

export const fetchMcpConnectorStates = async (): Promise<
  McpConnectorServerState[]
> => {
  let response: Response;
  try {
    response = await fetch(buildMcpConnectorsUrl(), {
      credentials: 'include',
      headers: SESSION_HEADERS,
    });
  } catch {
    return [];
  }

  if (!response.ok) {
    return [];
  }

  const body = (await response.json()) as {
    connectors?: McpConnectorServerState[];
  };

  return body.connectors ?? [];
};

// Disconnects the signed-in user's connector account on the server. Removing
// the stored tokens is the only thing that revokes access; the catalog state
// is then refreshed from the server on the next load.
export const disconnectMcpCatalogEntry = async (
  entry: McpCatalogEntry,
): Promise<void> => {
  let response: Response;

  try {
    response = await fetch(buildMcpConnectorsUrl(`/${entry.id}`), {
      method: 'DELETE',
      credentials: 'include',
      headers: SESSION_HEADERS,
    });
  } catch {
    throw new McpConnectorStartError(
      'No se pudo contactar el servidor de conexiones.',
      entry.id,
    );
  }

  if (!response.ok) {
    throw new McpConnectorStartError(
      await readErrorMessage(response, 'No se pudo desconectar.'),
      entry.id,
    );
  }
};
