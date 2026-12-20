import { SESSION_COOKIE_OPT_IN_HEADER_NAME } from 'twenty-shared/constants';
import { REACT_APP_SERVER_BASE_URL } from '~/config';

const baseUrl = () => REACT_APP_SERVER_BASE_URL.replace(/\/+$/, '');

const SESSION_HEADERS: Record<string, string> = {
  [SESSION_COOKIE_OPT_IN_HEADER_NAME]: '1',
};

export const buildCatalogUrl = (path = ''): string =>
  `${baseUrl()}/catalog${path}`;

export type CatalogItem = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  type: string;
  category: string | null;
  publisherName: string;
  publisherDomain: string | null;
  iconUrl: string | null;
  sourceRepo: string | null;
  sourcePath?: string | null;
  commitSha?: string | null;
  verified: boolean;
  verificationMethod: string;
  verifiedAt?: string | null;
  status: string;
  trendingScore: number;
  installCount: number;
  authType: string;
  installCommand: string | null;
  starsCount: number;
  rawMarkdown?: string | null;
  manifestJson?: any;
};

export type CatalogCategory = {
  id: string;
  slug: string;
  name: string;
  iconName: string | null;
  sortOrder: number;
  count: number;
};

export type UserInstalledItem = {
  id: string;
  catalogItemId: string;
  installed: boolean;
  enabled: boolean;
  authType: string;
  connectionStatus: string;
  lastError: string | null;
  installedCommitSha: string | null;
  item: CatalogItem | null;
};

export type UserSkillPreference = {
  connectorSuggestions: boolean;
};

export type DoctorResult = {
  installed: boolean;
  active: boolean;
  authType: string;
  connectionStatus: string;
  mcpResponds: boolean;
  credentialValid: boolean;
  itemName?: string;
  appId?: string | null;
  providerConfigured?: boolean | null;
  checks: { name: string; ok: boolean; detail?: string }[];
};

export class CatalogApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'CatalogApiError';
    this.status = status;
  }
}

const readErrorMessage = async (response: Response): Promise<string> => {
  try {
    const body = (await response.json()) as any;
    return body.messages?.[0] ?? body.message ?? body.error ?? 'No se pudo completar la solicitud.';
  } catch {
    return 'No se pudo completar la solicitud.';
  }
};

const parseJson = async <T>(response: Response): Promise<T> => {
  try {
    return (await response.json()) as T;
  } catch {
    throw new CatalogApiError(
      'El servidor devolvió una respuesta inesperada.',
      response.status,
    );
  }
};

const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
  let response: Response;
  try {
    response = await fetch(buildCatalogUrl(path), {
      credentials: 'include',
      ...init,
      headers: { ...SESSION_HEADERS, ...(init?.headers ?? {}) },
    });
  } catch {
    throw new CatalogApiError('No se pudo conectar con el servidor.', 0);
  }
  if (!response.ok) {
    throw new CatalogApiError(await readErrorMessage(response), response.status);
  }
  return parseJson<T>(response);
};

export const listCatalogItems = (params: Record<string, string | boolean | number> = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') search.set(k, String(v));
  });
  const qs = search.toString();
  return request<{ items: CatalogItem[]; total: number; page: number; limit: number }>(
    `/items${qs ? `?${qs}` : ''}`,
  );
};

export type CatalogProvider = {
  provider: string;
  count: number;
};

export const listCatalogCategories = () => request<CatalogCategory[]>('/categories');

export const listCatalogProviders = () => request<CatalogProvider[]>('/providers');

export const getCatalogItem = (slug: string) =>
  request<CatalogItem>(`/items/${encodeURIComponent(slug)}`);

export const importCatalogGithub = (url: string, category?: string) =>
  request<CatalogItem[]>('/import-github', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, category }),
  });

export const syncCatalog = () =>
  request<{ synced: number; byProvider: Record<string, number> }>('/../admin/catalog/sync', {
    method: 'POST',
  });

export const buildUserItemsUrl = (path = ''): string =>
  `${baseUrl()}/user/items${path}`;

const requestUser = async <T>(path: string, init?: RequestInit): Promise<T> => {
  let response: Response;
  try {
    response = await fetch(buildUserItemsUrl(path), {
      credentials: 'include',
      ...init,
      headers: { ...SESSION_HEADERS, ...(init?.headers ?? {}) },
    });
  } catch {
    throw new CatalogApiError('No se pudo conectar con el servidor.', 0);
  }
  if (!response.ok) {
    throw new CatalogApiError(await readErrorMessage(response), response.status);
  }
  return parseJson<T>(response);
};

export const listUserItems = () => requestUser<UserInstalledItem[]>('');

export const installUserItem = (catalogItemId: string) =>
  requestUser('/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ catalogItemId }),
  });

export const patchUserItem = (id: string, dto: { enabled?: boolean; installed?: boolean }) =>
  requestUser(`/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });

export const connectUserItem = (
  id: string,
  method: 'oauth' | 'api_key',
  apiKey?: string,
) =>
  requestUser<{ connectionStatus: string; authorizationUrl?: string }>(`/${id}/connect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ method, apiKey }),
  });

export const doctorUserItem = (id: string) => requestUser<DoctorResult>(`/${id}/doctor`);

export const deleteUserItem = (id: string) =>
  requestUser(`/${id}`, { method: 'DELETE' });

export const getUserPreferences = () =>
  requestUser<UserSkillPreference>('/preferences');

export const patchUserPreferences = (connectorSuggestions: boolean) =>
  requestUser<UserSkillPreference>('/preferences', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ connectorSuggestions }),
  });
