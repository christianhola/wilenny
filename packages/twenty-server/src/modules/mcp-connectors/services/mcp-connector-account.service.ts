import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { DataSource, Repository } from 'typeorm';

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
  private tableEnsurePromise: Promise<void> | null = null;

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(McpConnectorAccountEntity)
    private readonly connectorAccountRepository: Repository<McpConnectorAccountEntity>,
    private readonly tokenEncryptionService: ConnectedAccountTokenEncryptionService,
    private readonly oauthService: McpConnectorOAuthService,
  ) {}

  // The core.mcpConnectorAccount table is created by an instance upgrade
  // command, but on instances where that command never ran (or the DB was
  // provisioned out of band) the table is missing and every connector read
  // fails with "relation does not exist". Create it lazily so connectors keep
  // working instead of breaking the whole settings page.
  private async ensureTableExists(): Promise<void> {
    if (this.tableEnsurePromise) {
      return this.tableEnsurePromise;
    }

    this.tableEnsurePromise = (async () => {
      try {
        await this.dataSource.query(
          'CREATE TABLE IF NOT EXISTS "core"."mcpConnectorAccount" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "workspaceId" uuid NOT NULL, "userId" uuid NOT NULL, "appId" character varying NOT NULL, "accessToken" character varying NOT NULL, "refreshToken" character varying, "expiresAt" TIMESTAMP WITH TIME ZONE, "grantedScopes" character varying array, "providerAccountId" character varying, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_mcpConnectorAccount" PRIMARY KEY ("id"))',
        );
        await this.dataSource.query(
          'CREATE UNIQUE INDEX IF NOT EXISTS "UQ_mcpConnectorAccount_workspace_user_app" ON "core"."mcpConnectorAccount" ("workspaceId", "userId", "appId")',
        );
        await this.dataSource.query(
          'CREATE INDEX IF NOT EXISTS "IDX_mcpConnectorAccount_workspace_user" ON "core"."mcpConnectorAccount" ("workspaceId", "userId")',
        );
        // CHECK constraints and FK are not supported with IF NOT EXISTS in
        // older Postgres, so add them defensively and ignore duplicates.
        const addConstraint = async (sql: string) => {
          try {
            await this.dataSource.query(sql);
          } catch {
            // constraint already exists (or unsupported) — ignore
          }
        };
        await addConstraint(
          'ALTER TABLE "core"."mcpConnectorAccount" ADD CONSTRAINT "CHK_mcpConnectorAccount_accessToken_encrypted" CHECK ("accessToken" LIKE \'enc:v2:%\')',
        );
        await addConstraint(
          'ALTER TABLE "core"."mcpConnectorAccount" ADD CONSTRAINT "CHK_mcpConnectorAccount_refreshToken_encrypted" CHECK ("refreshToken" IS NULL OR "refreshToken" LIKE \'enc:v2:%\')',
        );
        await addConstraint(
          'ALTER TABLE "core"."mcpConnectorAccount" ADD CONSTRAINT "FK_mcpConnectorAccount_workspace" FOREIGN KEY ("workspaceId") REFERENCES "core"."workspace"("id") ON DELETE CASCADE ON UPDATE NO ACTION',
        );
      } catch (error) {
        // Reset so a later call can retry.
        this.tableEnsurePromise = null;
        throw error;
      }
    })();

    return this.tableEnsurePromise;
  }

  async listForUser({
    workspaceId,
    userId,
  }: ConnectorSubject): Promise<McpConnectorAccountView[]> {
    await this.ensureTableExists();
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
    await this.ensureTableExists();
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
    await this.ensureTableExists();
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
    await this.ensureTableExists();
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
