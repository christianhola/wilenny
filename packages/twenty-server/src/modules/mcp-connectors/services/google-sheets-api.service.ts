import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import {
  RestMcpProviderService,
  type ConnectorToolContext,
  type ConnectorToolDefinition,
} from 'src/modules/mcp-connectors/services/rest-mcp-provider.service';

const APP_ID = 'google-sheets';
const SHEETS_BASE_URL = 'https://sheets.googleapis.com/v4/spreadsheets';
const valueGridSchema = z.array(z.array(z.string()));

@Injectable()
export class GoogleSheetsApiService extends RestMcpProviderService {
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
        name: 'sheets_get_spreadsheet',
        description: 'Get metadata and sheet list of a Google Sheets spreadsheet.',
        inputSchema: z.object({ spreadsheetId: z.string() }),
        execute: async (args, context) => {
          const { spreadsheetId } = args as { spreadsheetId: string };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}`,
          });
        },
      },
      {
        name: 'sheets_get_values',
        description: 'Read cell values from a range of a Google Sheets spreadsheet (e.g. "Sheet1!A1:C10").',
        inputSchema: z.object({
          spreadsheetId: z.string(),
          range: z.string().describe('A1 notation range, e.g. Sheet1!A1:C10'),
        }),
        execute: async (args, context) => {
          const { spreadsheetId, range } = args as { spreadsheetId: string; range: string };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}`,
          });
        },
      },
      {
        name: 'sheets_append_values',
        description: 'Append rows to a Google Sheets range. Requires explicit user approval.',
        inputSchema: z.object({
          spreadsheetId: z.string(),
          range: z.string(),
          values: valueGridSchema.describe('Rows of cell values'),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { spreadsheetId, range, values } = args as {
            spreadsheetId: string;
            range: string;
            values: string[][];
          };

          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}:append`,
            params: { valueInputOption: 'USER_ENTERED' },
            data: { values },
          });
        },
      },
      {
        name: 'sheets_update_values',
        description: 'Overwrite cell values in a Google Sheets range. Requires explicit user approval.',
        inputSchema: z.object({
          spreadsheetId: z.string(),
          range: z.string(),
          values: valueGridSchema.describe('Rows of cell values'),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { spreadsheetId, range, values } = args as {
            spreadsheetId: string;
            range: string;
            values: string[][];
          };

          return this.requestJson({
            ...ctx(context),
            method: 'PUT',
            url: `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}`,
            params: { valueInputOption: 'USER_ENTERED' },
            data: { values },
          });
        },
      },
      {
        name: 'sheets_create_spreadsheet',
        description: 'Create a new Google Sheets spreadsheet with a title. Requires explicit user approval.',
        inputSchema: z.object({ title: z.string() }),
        isWrite: true,
        execute: async (args, context) => {
          const { title } = args as { title: string };

          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: SHEETS_BASE_URL,
            data: { properties: { title } },
          });
        },
      },
    ];
  }
}
