import { Injectable } from '@nestjs/common';

import type { AxiosInstance } from 'axios';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import {
  RestMcpProviderService,
  type ConnectorToolContext,
  type ConnectorToolDefinition,
} from 'src/modules/mcp-connectors/services/rest-mcp-provider.service';

const APP_ID = 'google-drive';
const DRIVE_API_BASE_URL = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE_URL = 'https://www.googleapis.com/upload/drive/v3';
const DRIVE_API_TIMEOUT_MS = 20_000;
const DEFAULT_PAGE_SIZE = 20;

type DriveFile = {
  id: string;
  name: string;
  mimeType?: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
};

// Google Drive has no MCP endpoint: the connector wraps the REST API as
// tools. The access token always belongs to the calling user (appId
// "google-drive").
@Injectable()
export class GoogleDriveApiService extends RestMcpProviderService {
  constructor(
    secureHttpClientService: SecureHttpClientService,
    connectorAccountService: McpConnectorAccountService,
  ) {
    super(secureHttpClientService, connectorAccountService);
  }

  async listFiles({
    workspaceId,
    userId,
    accessToken,
    query,
    pageSize = DEFAULT_PAGE_SIZE,
  }: {
    workspaceId: string;
    userId: string;
    accessToken: string;
    query?: string;
    pageSize?: number;
  }): Promise<DriveFile[]> {
    const { data } = await this.buildClient({ workspaceId, userId, accessToken }).get<{
      files?: DriveFile[];
      nextPageToken?: string;
    }>(`${DRIVE_API_BASE_URL}/files`, {
      params: {
        q: query,
        pageSize,
        fields: 'files(id,name,mimeType,modifiedTime,size,webViewLink),nextPageToken',
        orderBy: 'modifiedTime desc',
        includeItemsFromAllDrives: true,
        supportsAllDrives: true,
      },
    });

    return data.files ?? [];
  }

  async getFile({
    workspaceId,
    userId,
    accessToken,
    fileId,
  }: {
    workspaceId: string;
    userId: string;
    accessToken: string;
    fileId: string;
  }): Promise<DriveFile> {
    const { data } = await this.buildClient({ workspaceId, userId, accessToken }).get<DriveFile>(
      `${DRIVE_API_BASE_URL}/files/${encodeURIComponent(fileId)}`,
      {
        params: {
          fields: 'id,name,mimeType,modifiedTime,size,webViewLink,description',
          supportsAllDrives: true,
        },
      },
    );

    return data;
  }

  getToolDefinitions(): ConnectorToolDefinition[] {
    const ctx = (context: ConnectorToolContext) => ({
      appId: APP_ID,
      workspaceId: context.workspaceId,
      userId: context.userId,
    });

    return [
      {
        name: 'drive_list_files',
        description: 'List Google Drive files. Optionally pass a Drive query (e.g. "name contains \'report\'").',
        inputSchema: z.object({
          query: z.string().optional().describe('Google Drive query string'),
          pageSize: z.number().int().min(1).max(1000).optional(),
        }),
        execute: async (args, context) => {
          const { query, pageSize } = args as { query?: string; pageSize?: number };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${DRIVE_API_BASE_URL}/files`,
            params: {
              q: query,
              pageSize: pageSize ?? DEFAULT_PAGE_SIZE,
              fields: 'files(id,name,mimeType,modifiedTime,size,webViewLink),nextPageToken',
              orderBy: 'modifiedTime desc',
              includeItemsFromAllDrives: true,
              supportsAllDrives: true,
            },
          });
        },
      },
      {
        name: 'drive_get_file',
        description: 'Get metadata of one Google Drive file by id.',
        inputSchema: z.object({ fileId: z.string() }),
        execute: async (args, context) => {
          const { fileId } = args as { fileId: string };

          return this.requestJson({
            ...ctx(context),
            method: 'GET',
            url: `${DRIVE_API_BASE_URL}/files/${encodeURIComponent(fileId)}`,
            params: {
              fields: 'id,name,mimeType,modifiedTime,size,webViewLink,description',
              supportsAllDrives: true,
            },
          });
        },
      },
      {
        name: 'drive_read_file_content',
        description: 'Read the text content of a Google Drive file. Google Docs/Sheets/Slides are exported as text by default.',
        inputSchema: z.object({
          fileId: z.string(),
          exportMimeType: z.string().optional().describe('Export MIME type for Google Workspace files, default text/plain'),
        }),
        execute: async (args, context) => {
          const { fileId, exportMimeType } = args as { fileId: string; exportMimeType?: string };
          const metadata = await this.requestJson<DriveFile>({
            ...ctx(context),
            method: 'GET',
            url: `${DRIVE_API_BASE_URL}/files/${encodeURIComponent(fileId)}`,
            params: { fields: 'id,name,mimeType', supportsAllDrives: true },
          });
          const isGoogleWorkspaceFile = (metadata.mimeType ?? '').startsWith('application/vnd.google-apps.');
          const content = isGoogleWorkspaceFile
            ? await this.requestJson<string>({
                ...ctx(context),
                method: 'GET',
                url: `${DRIVE_API_BASE_URL}/files/${encodeURIComponent(fileId)}/export`,
                params: { mimeType: exportMimeType ?? 'text/plain' },
                responseType: 'text',
              })
            : await this.requestJson<string>({
                ...ctx(context),
                method: 'GET',
                url: `${DRIVE_API_BASE_URL}/files/${encodeURIComponent(fileId)}`,
                params: { alt: 'media', supportsAllDrives: true },
                responseType: 'text',
              });

          return { fileId, name: metadata.name, mimeType: metadata.mimeType, content };
        },
      },
      {
        name: 'drive_create_folder',
        description: 'Create a folder in Google Drive. Requires explicit user approval.',
        inputSchema: z.object({
          name: z.string(),
          parentId: z.string().optional().describe('Parent folder id'),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { name, parentId } = args as { name: string; parentId?: string };

          return this.requestJson({
            ...ctx(context),
            method: 'POST',
            url: `${DRIVE_API_BASE_URL}/files`,
            params: { fields: 'id,name,mimeType,webViewLink', supportsAllDrives: true },
            data: {
              name,
              mimeType: 'application/vnd.google-apps.folder',
              ...(isDefined(parentId) && { parents: [parentId] }),
            },
          });
        },
      },
      {
        name: 'drive_upload_text_file',
        description: 'Upload a new text-based file to Google Drive. Requires explicit user approval.',
        inputSchema: z.object({
          name: z.string(),
          content: z.string(),
          mimeType: z.string().optional().describe('MIME type, default text/plain'),
          parentId: z.string().optional().describe('Parent folder id'),
        }),
        isWrite: true,
        execute: async (args, context) => {
          const { name, content, mimeType, parentId } = args as {
            name: string;
            content: string;
            mimeType?: string;
            parentId?: string;
          };
          const resolvedMimeType = mimeType ?? 'text/plain';
          const created = await this.requestJson<DriveFile>({
            ...ctx(context),
            method: 'POST',
            url: `${DRIVE_API_BASE_URL}/files`,
            params: { fields: 'id,name,mimeType,webViewLink', supportsAllDrives: true },
            data: {
              name,
              mimeType: resolvedMimeType,
              ...(isDefined(parentId) && { parents: [parentId] }),
            },
          });

          await this.requestJson({
            ...ctx(context),
            method: 'PATCH',
            url: `${DRIVE_UPLOAD_BASE_URL}/files/${encodeURIComponent(created.id)}`,
            params: { uploadType: 'media', supportsAllDrives: true },
            data: content,
            headers: { 'Content-Type': resolvedMimeType },
          });

          return created;
        },
      },
    ];
  }

  private buildClient({
    workspaceId,
    userId,
    accessToken,
  }: {
    workspaceId: string;
    userId: string;
    accessToken: string;
  }): AxiosInstance {
    return this.secureHttpClientService.getHttpClient(
      {
        timeout: DRIVE_API_TIMEOUT_MS,
        headers: { Authorization: `Bearer ${accessToken}` },
      },
      { workspaceId, userId, source: 'mcp-connector' },
    );
  }
}
