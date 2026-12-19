import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import {
  RestMcpProviderService,
  type ConnectorToolContext,
  type ConnectorToolDefinition,
} from 'src/modules/mcp-connectors/services/rest-mcp-provider.service';

const APP_ID = 'google-apps-script';
const SCRIPT_BASE_URL = 'https://script.googleapis.com/v1';

@Injectable()
export class GoogleAppsScriptApiService extends RestMcpProviderService {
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
        name: 'appsscript_get_project',
        description: 'Get metadata of an Apps Script project by script id.',
        inputSchema: z.object({ scriptId: z.string() }),
        execute: async (args, context) => {
          const { scriptId } = args as { scriptId: string };
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${SCRIPT_BASE_URL}/projects/${encodeURIComponent(scriptId)}`,
          });
        },
      },
      {
        name: 'appsscript_get_content',
        description: 'Get the source files of an Apps Script project.',
        inputSchema: z.object({ scriptId: z.string() }),
        execute: async (args, context) => {
          const { scriptId } = args as { scriptId: string };
          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${SCRIPT_BASE_URL}/projects/${encodeURIComponent(scriptId)}/content`,
          });
        },
      },
      {
        name: 'appsscript_create_project',
        description: 'Create a new Apps Script project. Requires explicit user approval.',
        inputSchema: z.object({
          title: z.string(),
          parentId: z.string().optional().describe('Drive folder id to create the project in'),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { title, parentId } = args as { title: string; parentId?: string };
          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${SCRIPT_BASE_URL}/projects`,
            data: {
              title,
              ...(parentId !== undefined && { parentId }),
            },
          });
        },
      },
    ];
  }
}
