import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import {
  RestMcpProviderService,
  type ConnectorToolContext,
  type ConnectorToolDefinition,
} from 'src/modules/mcp-connectors/services/rest-mcp-provider.service';

const APP_ID = 'google-docs';
const DOCS_BASE_URL = 'https://docs.googleapis.com/v1';

type GoogleDoc = {
  documentId?: string;
  title?: string;
  body?: { content?: Array<{ endIndex?: number }> };
};

@Injectable()
export class GoogleDocsApiService extends RestMcpProviderService {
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
        name: 'docs_get_document',
        description: 'Read a Google Docs document by id (text and structure).',
        inputSchema: z.object({ documentId: z.string() }),
        execute: async (args, context) => {
          const { documentId } = args as { documentId: string };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${DOCS_BASE_URL}/documents/${encodeURIComponent(documentId)}`,
          });
        },
      },
      {
        name: 'docs_create_document',
        description: 'Create a new Google Docs document with a title. Requires explicit user approval.',
        inputSchema: z.object({ title: z.string() }),
        isWrite: true,
        execute: async (args, context) => {
          const { title } = args as { title: string };

          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${DOCS_BASE_URL}/documents`,
            data: { title },
          });
        },
      },
      {
        name: 'docs_append_text',
        description: 'Append plain text at the end of a Google Docs document. Requires explicit user approval.',
        inputSchema: z.object({
          documentId: z.string(),
          text: z.string(),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { documentId, text } = args as { documentId: string; text: string };
          const document = await this.requestJson<GoogleDoc>({
            ...ctx(context),
            method: 'GET',
            url: `${DOCS_BASE_URL}/documents/${encodeURIComponent(documentId)}`,
          });
          const content = document.body?.content ?? [];
          const lastEndIndex = content[content.length - 1]?.endIndex ?? 2;
          const insertIndex = Math.max(lastEndIndex - 1, 1);

          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${DOCS_BASE_URL}/documents/${encodeURIComponent(documentId)}:batchUpdate`,
            data: {
              requests: [{ insertText: { location: { index: insertIndex }, text } }],
            },
          });
        },
      },
      {
        name: 'docs_replace_text',
        description: 'Replace all occurrences of a text in a Google Docs document. Requires explicit user approval.',
        inputSchema: z.object({
          documentId: z.string(),
          searchText: z.string(),
          replaceText: z.string(),
          matchCase: z.boolean().optional(),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { documentId, searchText, replaceText, matchCase } = args as {
            documentId: string;
            searchText: string;
            replaceText: string;
            matchCase?: boolean;
          };

          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${DOCS_BASE_URL}/documents/${encodeURIComponent(documentId)}:batchUpdate`,
            data: {
              requests: [
                {
                  replaceAllText: {
                    containsText: { text: searchText, matchCase: matchCase ?? true },
                    replaceText,
                  },
                },
              ],
            },
          });
        },
      },
    ];
  }
}
