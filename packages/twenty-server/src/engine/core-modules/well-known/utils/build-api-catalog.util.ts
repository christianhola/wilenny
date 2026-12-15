import { ApiPath } from 'twenty-shared/types';

// Wilenny has no external docs site yet: service-doc points at each host's
// own live OpenAPI / server card instead of the upstream documentation.

// Points at each host's live OpenAPI, generated per workspace with its custom objects.
export const buildApiCatalog = (baseUrl: string) => ({
  linkset: [
    {
      anchor: `${baseUrl}/${ApiPath.Rest}`,
      'service-desc': [
        {
          href: `${baseUrl}/${ApiPath.Rest}/open-api/core`,
          type: 'application/json',
        },
      ],
      'service-doc': [
        { href: `${baseUrl}/${ApiPath.Rest}/open-api/core`, type: 'text/html' },
      ],
      'service-meta': [
        {
          href: `${baseUrl}/${ApiPath.WellKnown}/oauth-protected-resource`,
          type: 'application/json',
        },
      ],
    },
    {
      anchor: `${baseUrl}/${ApiPath.Rest}/metadata`,
      'service-desc': [
        {
          href: `${baseUrl}/${ApiPath.Rest}/open-api/metadata`,
          type: 'application/json',
        },
      ],
      'service-doc': [
        {
          href: `${baseUrl}/${ApiPath.Rest}/open-api/metadata`,
          type: 'text/html',
        },
      ],
    },
    {
      anchor: `${baseUrl}/${ApiPath.GraphQL}`,
      'service-doc': [
        { href: `${baseUrl}/${ApiPath.Rest}/open-api/core`, type: 'text/html' },
      ],
    },
    {
      anchor: `${baseUrl}/${ApiPath.Mcp}`,
      'service-desc': [
        {
          href: `${baseUrl}/${ApiPath.WellKnown}/mcp/server-card.json`,
          type: 'application/json',
        },
      ],
      'service-doc': [
        {
          href: `${baseUrl}/${ApiPath.WellKnown}/mcp/server-card.json`,
          type: 'text/html',
        },
      ],
    },
  ],
});
