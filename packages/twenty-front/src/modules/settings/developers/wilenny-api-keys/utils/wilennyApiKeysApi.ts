import { SESSION_COOKIE_OPT_IN_HEADER_NAME } from 'twenty-shared/constants';

import { REACT_APP_SERVER_BASE_URL } from '~/config';

const baseUrl = () => REACT_APP_SERVER_BASE_URL.replace(/\/+$/, '');

// Same contract the MCP connectors use: the server only honours (and
// issues) the session cookie on requests that opt in explicitly.
const SESSION_HEADERS: Record<string, string> = {
  [SESSION_COOKIE_OPT_IN_HEADER_NAME]: '1',
};

export const buildWilennyApiKeysUrl = (path = ''): string =>
  `${baseUrl()}/wilenny-api-keys${path}`;

export type WilennyApiKey = {
  id: string;
  name: string;
  keyPrefix: string;
  permissionLevel: number;
  userId: string;
  workspaceId: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreatedWilennyApiKey = WilennyApiKey & {
  // Shown once at creation. Never stored, never returned again.
  plainTextKey: string;
};

export class WilennyApiKeysApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'WilennyApiKeysApiError';
    this.status = status;
  }
}

const readErrorMessage = async (response: Response): Promise<string> => {
  try {
    const body = (await response.json()) as {
      error?: string;
      message?: string;
      messages?: string[];
      errors?: { message?: string }[];
    };

    // Server errors carry the human-readable text in `messages[0]` (or
    // `message`); `error` is only the class name.
    return (
      body.messages?.[0] ??
      body.message ??
      body.errors?.[0]?.message ??
      body.error ??
      'Request failed.'
    );
  } catch {
    return 'Request failed.';
  }
};

const request = async <T>(
  path: string,
  init?: RequestInit,
  fallbackMessage = 'Could not reach the server. Check your connection and try again.',
): Promise<T> => {
  let response: Response;

  try {
    response = await fetch(buildWilennyApiKeysUrl(path), {
      credentials: 'include',
      ...init,
      headers: {
        ...SESSION_HEADERS,
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new WilennyApiKeysApiError(fallbackMessage, 0);
  }

  if (!response.ok) {
    throw new WilennyApiKeysApiError(
      await readErrorMessage(response),
      response.status,
    );
  }

  return (await response.json()) as T;
};

export const listWilennyApiKeys = (): Promise<WilennyApiKey[]> =>
  request<WilennyApiKey[]>('', undefined, 'Your API keys could not be loaded.');

export const createWilennyApiKey = (
  name: string,
): Promise<CreatedWilennyApiKey> =>
  request<CreatedWilennyApiKey>(
    '',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    },
    'The API key could not be created.',
  );

export const updateWilennyApiKeyLevel = (
  id: string,
  permissionLevel: number,
): Promise<WilennyApiKey> =>
  request<WilennyApiKey>(
    `/${id}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ permissionLevel }),
    },
    'The API key level could not be updated.',
  );

export const revokeWilennyApiKey = (id: string): Promise<WilennyApiKey> =>
  request<WilennyApiKey>(
    `/${id}`,
    { method: 'DELETE' },
    'The API key could not be revoked.',
  );
