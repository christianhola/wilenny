import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import {
  RestMcpProviderService,
  type ConnectorToolContext,
  type ConnectorToolDefinition,
} from 'src/modules/mcp-connectors/services/rest-mcp-provider.service';

const APP_ID = 'google-forms';
const FORMS_BASE_URL = 'https://forms.googleapis.com/v1';

@Injectable()
export class GoogleFormsApiService extends RestMcpProviderService {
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
        name: 'forms_get_form',
        description: 'Get a Google Form by id, including its questions.',
        inputSchema: z.object({ formId: z.string() }),
        execute: async (args, context) => {
          const { formId } = args as { formId: string };
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${FORMS_BASE_URL}/forms/${encodeURIComponent(formId)}`,
          });
        },
      },
      {
        name: 'forms_list_responses',
        description: 'List responses submitted to a Google Form.',
        inputSchema: z.object({
          formId: z.string(),
          pageSize: z.number().int().min(1).max(5000).optional(),
          pageToken: z.string().optional(),
          filter: z.string().optional(),
        }),
        execute: async (args, context) => {
          const { formId, pageSize, pageToken, filter } = args as {
            formId: string;
            pageSize?: number;
            pageToken?: string;
            filter?: string;
          };
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${FORMS_BASE_URL}/forms/${encodeURIComponent(formId)}/responses`,
            params: { pageSize, pageToken, filter },
          });
        },
      },
      {
        name: 'forms_get_response',
        description: 'Get one response to a Google Form.',
        inputSchema: z.object({
          formId: z.string(),
          responseId: z.string(),
        }),
        execute: async (args, context) => {
          const { formId, responseId } = args as { formId: string; responseId: string };
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${FORMS_BASE_URL}/forms/${encodeURIComponent(formId)}/responses/${encodeURIComponent(responseId)}`,
          });
        },
      },
      {
        name: 'forms_create_form',
        description: 'Create a new Google Form with a title. Requires explicit user approval.',
        inputSchema: z.object({
          title: z.string(),
          documentTitle: z.string().optional(),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { title, documentTitle } = args as { title: string; documentTitle?: string };
          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${FORMS_BASE_URL}/forms`,
            data: {
              info: { title, documentTitle: documentTitle ?? title },
            },
          });
        },
      },
    ];
  }
}
