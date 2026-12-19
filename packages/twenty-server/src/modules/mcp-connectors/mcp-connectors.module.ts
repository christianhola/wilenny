import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SecureHttpClientModule } from 'src/engine/core-modules/secure-http-client/secure-http-client.module';
import { TokenModule } from 'src/engine/core-modules/auth/token/token.module';
import { WorkspaceCacheStorageModule } from 'src/engine/workspace-cache-storage/workspace-cache-storage.module';
import { ConnectedAccountTokenEncryptionModule } from 'src/engine/metadata-modules/connected-account/services/connected-account-token-encryption.module';
import { JwtAuthGuard } from 'src/engine/guards/jwt-auth.guard';
import { McpConnectorAccountEntity } from 'src/modules/mcp-connectors/entities/mcp-connector-account.entity';
import { McpConnectorsController } from 'src/modules/mcp-connectors/mcp-connectors.controller';
import { McpOAuthCallbackController } from 'src/modules/mcp-connectors/mcp-oauth-callback.controller';
import { McpOAuthCallbackAliasController } from 'src/modules/mcp-connectors/mcp-oauth-callback-alias.controller';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import { McpConnectorOAuthService } from 'src/modules/mcp-connectors/services/mcp-connector-oauth.service';
import { McpConnectorOAuthStateService } from 'src/modules/mcp-connectors/services/mcp-connector-oauth-state.service';
import { CanvaApiService } from 'src/modules/mcp-connectors/services/canva-api.service';
import { CursorApiService } from 'src/modules/mcp-connectors/services/cursor-api.service';
import { GmailApiService } from 'src/modules/mcp-connectors/services/gmail-api.service';
import { GoogleCalendarApiService } from 'src/modules/mcp-connectors/services/google-calendar-api.service';
import { GoogleAdminApiService } from 'src/modules/mcp-connectors/services/google-admin-api.service';
import { GoogleAnalyticsApiService } from 'src/modules/mcp-connectors/services/google-analytics-api.service';
import { GoogleAppsScriptApiService } from 'src/modules/mcp-connectors/services/google-apps-script-api.service';
import { GoogleBusinessProfileApiService } from 'src/modules/mcp-connectors/services/google-business-profile-api.service';
import { GoogleChatApiService } from 'src/modules/mcp-connectors/services/google-chat-api.service';
import { GoogleContactsApiService } from 'src/modules/mcp-connectors/services/google-contacts-api.service';
import { GoogleDocsApiService } from 'src/modules/mcp-connectors/services/google-docs-api.service';
import { GoogleFormsApiService } from 'src/modules/mcp-connectors/services/google-forms-api.service';
import { GoogleMeetApiService } from 'src/modules/mcp-connectors/services/google-meet-api.service';
import { GoogleSlidesApiService } from 'src/modules/mcp-connectors/services/google-slides-api.service';
import { GoogleDriveApiService } from 'src/modules/mcp-connectors/services/google-drive-api.service';
import { GoogleSheetsApiService } from 'src/modules/mcp-connectors/services/google-sheets-api.service';
import { LinearApiService } from 'src/modules/mcp-connectors/services/linear-api.service';
import { NotionApiService } from 'src/modules/mcp-connectors/services/notion-api.service';
import { RemoteMcpClientService } from 'src/modules/mcp-connectors/services/remote-mcp-client.service';
import { SupabaseApiService } from 'src/modules/mcp-connectors/services/supabase-api.service';
import { VercelApiService } from 'src/modules/mcp-connectors/services/vercel-api.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([McpConnectorAccountEntity]),
    ConnectedAccountTokenEncryptionModule,
    SecureHttpClientModule,
    TokenModule,
    WorkspaceCacheStorageModule,
  ],
  controllers: [
    McpConnectorsController,
    McpOAuthCallbackController,
    McpOAuthCallbackAliasController,
  ],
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
    GoogleAdminApiService,
    GoogleAnalyticsApiService,
    GoogleAppsScriptApiService,
    GoogleBusinessProfileApiService,
    GoogleChatApiService,
    GoogleFormsApiService,
    GoogleMeetApiService,
    GoogleSlidesApiService,
    CanvaApiService,
    VercelApiService,
    CursorApiService,
    SupabaseApiService,
    LinearApiService,
    NotionApiService,
    RemoteMcpClientService,
    JwtAuthGuard,
  ],
  exports: [
    McpConnectorAccountService,
    McpConnectorOAuthService,
    McpConnectorOAuthStateService,
    RemoteMcpClientService,
    GmailApiService,
    GoogleCalendarApiService,
    GoogleContactsApiService,
    GoogleDocsApiService,
    GoogleDriveApiService,
    GoogleSheetsApiService,
    GoogleAdminApiService,
    GoogleAnalyticsApiService,
    GoogleAppsScriptApiService,
    GoogleBusinessProfileApiService,
    GoogleChatApiService,
    GoogleFormsApiService,
    GoogleMeetApiService,
    GoogleSlidesApiService,
    CanvaApiService,
    VercelApiService,
    CursorApiService,
    SupabaseApiService,
    LinearApiService,
    NotionApiService,
  ],
})
export class McpConnectorsModule {}
