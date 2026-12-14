import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { type EncryptedString } from 'src/engine/core-modules/secret-encryption/branded-strings/encrypted-string.type';
import { type PlaintextString } from 'src/engine/core-modules/secret-encryption/branded-strings/plaintext-string.type';
import { ConnectedAccountTokenEncryptionService } from 'src/engine/metadata-modules/connected-account/services/connected-account-token-encryption.service';
import { McpConnectorAccountEntity } from 'src/modules/mcp-connectors/entities/mcp-connector-account.entity';
import {
  McpConnectorException,
  McpConnectorExceptionCode,
} from 'src/modules/mcp-connectors/mcp-connector.exception';
import { type McpConnectorTokenResponse } from 'src/modules/mcp-connectors/providers/mcp-connector-provider.type';
import { McpConnectorOAuthService } from 'src/modules/mcp-connectors/services/mcp-connector-oauth.service';

export type McpConnectorAccountView = {
  appId: string;
  connectedAt: string;
  expiresAt: string | null;
  grantedScopes: string[];
};

type ConnectorSubject = {
  workspaceId: string;
  userId: string;
};

// Per-user connector storage. Every read and write is scoped by
// (workspaceId, userId): a connection row is never visible to another
// person, and tokens only exist here as AES-GCM v2 ciphertext.
@Injectable()
export class McpConnectorAccountService {
  constructor(
    @InjectRepository(McpConnectorAccountEntity)
    private readonly connectorAccountRepository: Repository<McpConnectorAccountEntity>,
    private readonly tokenEncryptionService: ConnectedAccountTokenEncryptionService,
    private readonly oauthService: McpConnectorOAuthService,
  ) {}

  async listForUser({
    workspaceId,
    userId,
  }: ConnectorSubject): Promise<McpConnectorAccountView[]> {
    const accounts = await this.connectorAccountRepository.find({
      where: { workspaceId, userId },
      order: { createdAt: 'ASC' },
    });

    return accounts.map((account) => this.toView(account));
  }

  async findForUser({
    workspaceId,
    userId,
    appId,
  }: ConnectorSubject & { appId: string }): Promise<McpConnectorAccountEntity | null> {
    return this.connectorAccountRepository.findOne({
      where: { workspaceId, userId, appId },
    });
  }

  async saveTokensForUser({
    workspaceId,
    userId,
    appId,
    tokens,
  }: ConnectorSubject & {
    appId: string;
    tokens: McpConnectorTokenResponse;
  }): Promise<McpConnectorAccountEntity> {
    const { encryptedAccessToken, encryptedRefreshToken } =
      this.tokenEncryptionService.encryptTokenPair({
        accessToken: tokens.accessToken as PlaintextString,
        refreshToken: tokens.refreshToken as PlaintextString | null,
        workspaceId,
      });

    const expiresAt = isDefined(tokens.expiresInSeconds)
      ? new Date(Date.now() + tokens.expiresInSeconds * 1000)
      : null;

    const existing = await this.findForUser({ workspaceId, userId, appId });

    if (existing) {
      existing.accessToken = encryptedAccessToken;
      existing.refreshToken = encryptedRefreshToken;
      existing.expiresAt = expiresAt;
      existing.grantedScopes = tokens.scopes;
      existing.providerAccountId = tokens.providerAccountId;

      return this.connectorAccountRepository.save(existing);
    }

    const account = this.connectorAccountRepository.create({
      workspaceId,
      userId,
      appId,
      accessToken: encryptedAccessToken,
      refreshToken: encryptedRefreshToken,
      expiresAt,
      grantedScopes: tokens.scopes,
      providerAccountId: tokens.providerAccountId,
    });

    return this.connectorAccountRepository.save(account);
  }

  async deleteForUser({
    workspaceId,
    userId,
    appId,
  }: ConnectorSubject & { appId: string }): Promise<boolean> {
    const existing = await this.findForUser({ workspaceId, userId, appId });

    if (!existing) {
      return false;
    }

    await this.connectorAccountRepository.delete(existing.id);

    return true;
  }

  // Decrypts the caller's own tokens. Refreshes first when expired (or about
  // to), persisting the new pair encrypted. Never returns another user's row.
  async resolveAccessTokenForUser({
    workspaceId,
    userId,
    appId,
    provider,
    httpClient,
  }: ConnectorSubject & {
    appId: string;
    provider: Parameters<McpConnectorOAuthService['refreshAccessToken']>[0]['provider'];
    httpClient: Parameters<McpConnectorOAuthService['refreshAccessToken']>[0]['httpClient'];
  }): Promise<string> {
    const account = await this.findForUser({ workspaceId, userId, appId });

    if (!account) {
      throw new McpConnectorException(
        `No ${appId} connection for this user`,
        McpConnectorExceptionCode.CONNECTOR_NOT_CONNECTED,
      );
    }

    const isExpired =
      isDefined(account.expiresAt) && account.expiresAt.getTime() <= Date.now();

    if (isExpired && isDefined(account.refreshToken)) {
      const refreshToken = this.tokenEncryptionService.decrypt({
        ciphertext: account.refreshToken as EncryptedString,
        workspaceId,
      });

      const refreshed = await this.oauthService.refreshAccessToken({
        provider,
        refreshToken,
        httpClient,
        workspaceId,
      });

      const saved = await this.saveTokensForUser({
        workspaceId,
        userId,
        appId,
        tokens: refreshed,
      });

      return this.tokenEncryptionService.decrypt({
        ciphertext: saved.accessToken as EncryptedString,
        workspaceId,
      });
    }

    return this.tokenEncryptionService.decrypt({
      ciphertext: account.accessToken as EncryptedString,
      workspaceId,
    });
  }

  private toView(account: McpConnectorAccountEntity): McpConnectorAccountView {
    return {
      appId: account.appId,
      connectedAt: account.createdAt.toISOString(),
      expiresAt: account.expiresAt ? account.expiresAt.toISOString() : null,
      grantedScopes: account.grantedScopes ?? [],
    };
  }
}
