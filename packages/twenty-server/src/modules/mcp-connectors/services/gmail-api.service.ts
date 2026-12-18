import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import {
  RestMcpProviderService,
  type ConnectorToolContext,
  type ConnectorToolDefinition,
} from 'src/modules/mcp-connectors/services/rest-mcp-provider.service';

const APP_ID = 'gmail';
const GMAIL_BASE_URL = 'https://gmail.googleapis.com/gmail/v1/users/me';

const buildRawEmail = ({
  to,
  subject,
  body,
  cc,
  bcc,
}: {
  to: string;
  subject: string;
  body: string;
  cc?: string;
  bcc?: string;
}): string => {
  const lines = [
    `To: ${to}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
  ];

  if (cc) {
    lines.push(`Cc: ${cc}`);
  }

  if (bcc) {
    lines.push(`Bcc: ${bcc}`);
  }

  lines.push('', body);

  return Buffer.from(lines.join('\r\n')).toString('base64url');
};

@Injectable()
export class GmailApiService extends RestMcpProviderService {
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
        name: 'gmail_list_messages',
        description: 'List the most recent Gmail messages in the connected account. Optionally filter with a Gmail search query.',
        inputSchema: z.object({
          query: z.string().optional().describe('Gmail search query, e.g. "from:ana is:unread"'),
          maxResults: z.number().int().min(1).max(100).optional(),
        }),
        execute: async (args, context) => {
          const { query, maxResults } = args as { query?: string; maxResults?: number };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${GMAIL_BASE_URL}/messages`,
            params: { q: query, maxResults },
          });
        },
      },
      {
        name: 'gmail_search_messages',
        description: 'Search Gmail messages with a Gmail query (sender, subject, labels, date, etc.).',
        inputSchema: z.object({
          query: z.string().describe('Gmail search query'),
          maxResults: z.number().int().min(1).max(100).optional(),
        }),
        execute: async (args, context) => {
          const { query, maxResults } = args as { query: string; maxResults?: number };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${GMAIL_BASE_URL}/messages`,
            params: { q: query, maxResults },
          });
        },
      },
      {
        name: 'gmail_get_message',
        description: 'Get one Gmail message by id, including headers and body.',
        inputSchema: z.object({
          messageId: z.string().describe('Gmail message id'),
          format: z.enum(['full', 'metadata', 'minimal']).optional(),
        }),
        execute: async (args, context) => {
          const { messageId, format } = args as { messageId: string; format?: string };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${GMAIL_BASE_URL}/messages/${encodeURIComponent(messageId)}`,
            params: { format: format ?? 'full' },
          });
        },
      },
      {
        name: 'gmail_send_email',
        description: 'Send an email from the connected Gmail account. Requires explicit user approval.',
        inputSchema: z.object({
          to: z.string().describe('Recipient email address'),
          subject: z.string(),
          body: z.string(),
          cc: z.string().optional(),
          bcc: z.string().optional(),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { to, subject, body, cc, bcc } = args as {
            to: string;
            subject: string;
            body: string;
            cc?: string;
            bcc?: string;
          };

          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${GMAIL_BASE_URL}/messages/send`,
            data: { raw: buildRawEmail({ to, subject, body, cc, bcc }) },
          });
        },
      },
      {
        name: 'gmail_create_draft',
        description: 'Create a Gmail draft without sending it. Requires explicit user approval.',
        inputSchema: z.object({
          to: z.string(),
          subject: z.string(),
          body: z.string(),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { to, subject, body } = args as { to: string; subject: string; body: string };

          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${GMAIL_BASE_URL}/drafts`,
            data: { message: { raw: buildRawEmail({ to, subject, body }) } },
          });
        },
      },
    ];
  }
}
