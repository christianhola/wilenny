import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import {
  RestMcpProviderService,
  type ConnectorToolContext,
  type ConnectorToolDefinition,
} from 'src/modules/mcp-connectors/services/rest-mcp-provider.service';

const APP_ID = 'google-contacts';
const PEOPLE_BASE_URL = 'https://people.googleapis.com/v1';
const PERSON_FIELDS = 'names,emailAddresses,phoneNumbers';

const encodeResourceNamePath = (resourceName: string): string =>
  resourceName.split('/').map(encodeURIComponent).join('/');

@Injectable()
export class GoogleContactsApiService extends RestMcpProviderService {
  constructor(
    secureHttpClientService: SecureHttpClientService,
    connectorAccountService: McpConnectorAccountService,
  ) {
    super(secureHttpClientService, connectorAccountService);
  }

  getToolDefinitions(): ConnectorToolDefinition[] {
    const ctx = (context: ConnectorToolContext) => ({
      appId: APP_ID,
      workspaceId: context.workspaceId,
      userId: context.userId,
    });

    return [
      {
        name: 'contacts_search_contacts',
        description: 'Search Google Contacts by name, email or phone.',
        inputSchema: z.object({
          query: z.string(),
          pageSize: z.number().int().min(1).max(30).optional(),
        }),
        execute: async (args, context) => {
          const { query, pageSize } = args as { query: string; pageSize?: number };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${PEOPLE_BASE_URL}/people:searchContacts`,
            params: { query, readMask: PERSON_FIELDS, pageSize },
          });
        },
      },
      {
        name: 'contacts_list_contacts',
        description: 'List the connected user Google Contacts.',
        inputSchema: z.object({
          pageSize: z.number().int().min(1).max(1000).optional(),
          pageToken: z.string().optional(),
        }),
        execute: async (args, context) => {
          const { pageSize, pageToken } = args as { pageSize?: number; pageToken?: string };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${PEOPLE_BASE_URL}/people/me/connections`,
            params: { personFields: PERSON_FIELDS, pageSize, pageToken },
          });
        },
      },
      {
        name: 'contacts_get_contact',
        description: 'Get one Google Contact by resource name (e.g. people/c123456).',
        inputSchema: z.object({ resourceName: z.string() }),
        execute: async (args, context) => {
          const { resourceName } = args as { resourceName: string };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${PEOPLE_BASE_URL}/${encodeResourceNamePath(resourceName)}`,
            params: { personFields: PERSON_FIELDS },
          });
        },
      },
      {
        name: 'contacts_create_contact',
        description: 'Create a new Google Contact. Requires explicit user approval.',
        inputSchema: z.object({
          givenName: z.string(),
          familyName: z.string().optional(),
          email: z.string().optional(),
          phone: z.string().optional(),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { givenName, familyName, email, phone } = args as {
            givenName: string;
            familyName?: string;
            email?: string;
            phone?: string;
          };

          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${PEOPLE_BASE_URL}/people:createContact`,
            data: {
              names: [{ givenName, familyName }],
              ...(email !== undefined && { emailAddresses: [{ value: email }] }),
              ...(phone !== undefined && { phoneNumbers: [{ value: phone }] }),
            },
          });
        },
      },
    ];
  }
}
