import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SecureHttpClientModule } from 'src/engine/core-modules/secure-http-client/secure-http-client.module';
import { TokenModule } from 'src/engine/core-modules/auth/token/token.module';
import { WorkspaceCacheStorageModule } from 'src/engine/workspace-cache-storage/workspace-cache-storage.module';
import { ConnectedAccountTokenEncryptionModule } from 'src/engine/metadata-modules/connected-account/services/connected-account-token-encryption.module';
import { JwtAuthGuard } from 'src/engine/guards/jwt-auth.guard';
import { McpConnectorAccountEntity } from 'src/modules/mcp-connectors/entities/mcp-connector-account.entity';
import { McpConnectorsController } from 'src/modules/mcp-connectors/mcp-connectors.controller';
import { McpOAuthCallbackAliasController } from 'src/modules/mcp-connectors/mcp-oauth-callback-alias.controller';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import { McpConnectorOAuthService } from 'src/modules/mcp-connectors/services/mcp-connector-oauth.service';
import { McpConnectorOAuthStateService } from 'src/modules/mcp-connectors/services/mcp-connector-oauth-state.service';
import { GmailApiService } from 'src/modules/mcp-connectors/services/gmail-api.service';
import { GoogleCalendarApiService } from 'src/modules/mcp-connectors/services/google-calendar-api.service';
import { GoogleContactsApiService } from 'src/modules/mcp-connectors/services/google-contacts-api.service';
import { GoogleDocsApiService } from 'src/modules/mcp-connectors/services/google-docs-api.service';
import { GoogleDriveApiService } from 'src/modules/mcp-connectors/services/google-drive-api.service';
import { GoogleSheetsApiService } from 'src/modules/mcp-connectors/services/google-sheets-api.service';
import { RemoteMcpClientService } from 'src/modules/mcp-connectors/services/remote-mcp-client.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([McpConnectorAccountEntity]),
    ConnectedAccountTokenEncryptionModule,
    SecureHttpClientModule,
    TokenModule,
    WorkspaceCacheStorageModule,
  ],
  controllers: [McpConnectorsController, McpOAuthCallbackAliasController],
  providers: [
    McpConnectorAccountService,
    McpConnectorOAuthService,
    McpConnectorOAuthStateService,
    GmailApiService,
    GoogleCalendarApiService,
    GoogleContactsApiService,
    GoogleDocsApiService,
    GoogleDriveApiService,
    GoogleSheetsApiService,
    RemoteMcpClientService,
    JwtAuthGuard,
  ],
  exports: [
    McpConnectorAccountService,
    RemoteMcpClientService,
    GmailApiService,
    GoogleCalendarApiService,
    GoogleContactsApiService,
    GoogleDocsApiService,
    GoogleDriveApiService,
    GoogleSheetsApiService,
  ],
})
export class McpConnectorsModule {}
