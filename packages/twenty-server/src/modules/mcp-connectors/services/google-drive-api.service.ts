import { Injectable } from '@nestjs/common';

import type { AxiosInstance } from 'axios';
import { isDefined } from 'twenty-shared/utils';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';

const DRIVE_API_BASE_URL = 'https://www.googleapis.com/drive/v3';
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

type DriveFileListResponse = {
  files?: DriveFile[];
  nextPageToken?: string;
};

// Google Drive has no MCP endpoint: the connector wraps the REST API as
// tools. The access token always belongs to the calling user.
@Injectable()
export class GoogleDriveApiService {
  constructor(private readonly secureHttpClientService: SecureHttpClientService) {}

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

  private buildClient({
    workspaceId,
    userId,
    accessToken,
  }: {
    workspaceId: string;
    userId: string;
    accessToken: string;
  }): AxiosInstance {
    void isDefined;

    return this.secureHttpClientService.getHttpClient(
      {
        timeout: DRIVE_API_TIMEOUT_MS,
        headers: { Authorization: `Bearer ${accessToken}` },
      },
      { workspaceId, userId, source: 'mcp-connector' },
    );
  }
}
