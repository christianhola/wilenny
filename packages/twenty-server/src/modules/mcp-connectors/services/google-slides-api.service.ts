import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import {
  RestMcpProviderService,
  type ConnectorToolContext,
  type ConnectorToolDefinition,
} from 'src/modules/mcp-connectors/services/rest-mcp-provider.service';

const APP_ID = 'google-slides';
const SLIDES_BASE_URL = 'https://slides.googleapis.com/v1';

@Injectable()
export class GoogleSlidesApiService extends RestMcpProviderService {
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
        name: 'slides_get_presentation',
        description: 'Get a Google Slides presentation by id, including its slides.',
        inputSchema: z.object({ presentationId: z.string() }),
        execute: async (args, context) => {
          const { presentationId } = args as { presentationId: string };
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${SLIDES_BASE_URL}/presentations/${encodeURIComponent(presentationId)}`,
          });
        },
      },
      {
        name: 'slides_get_page',
        description: 'Get one page (slide) of a presentation.',
        inputSchema: z.object({
          presentationId: z.string(),
          pageObjectId: z.string(),
        }),
        execute: async (args, context) => {
          const { presentationId, pageObjectId } = args as {
            presentationId: string;
            pageObjectId: string;
          };
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${SLIDES_BASE_URL}/presentations/${encodeURIComponent(presentationId)}/pages/${encodeURIComponent(pageObjectId)}`,
          });
        },
      },
      {
        name: 'slides_create_presentation',
        description: 'Create a new Google Slides presentation. Requires explicit user approval.',
        inputSchema: z.object({ title: z.string() }),
        isWrite: true,
        execute: async (args, context) => {
          const { title } = args as { title: string };
          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${SLIDES_BASE_URL}/presentations`,
            data: { title },
          });
        },
      },
    ];
  }
}
