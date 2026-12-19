import { Test, type TestingModule } from '@nestjs/testing';

import {
  GithubAuthController,
  NotionAuthController,
  TwitterAuthController,
} from 'src/engine/core-modules/auth/controllers/social-auth.controller';
import { AuthService } from 'src/engine/core-modules/auth/services/auth.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import { McpConnectorOAuthService } from 'src/modules/mcp-connectors/services/mcp-connector-oauth.service';
import { McpConnectorOAuthStateService } from 'src/modules/mcp-connectors/services/mcp-connector-oauth-state.service';
import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';

const makeConfig = (overrides: Record<string, unknown> = {}) =>
  ({
    get: jest.fn((key: string) => {
      const defaults: Record<string, unknown> = {
        SERVER_URL: 'http://localhost:3000',
        AUTH_GITHUB_CLIENT_ID: 'client-id',
        AUTH_GITHUB_CLIENT_SECRET: 'client-secret',
        AUTH_NOTION_CLIENT_ID: 'notion-client-id',
        AUTH_NOTION_CLIENT_SECRET: 'notion-client-secret',
        AUTH_TWITTER_CLIENT_ID: 'twitter-client-id',
        AUTH_TWITTER_CLIENT_SECRET: 'twitter-client-secret',
        ...overrides,
      };
      return defaults[key];
    }),
  }) as any;

const makeDomain = () =>
  ({
    buildBaseUrl: jest.fn(() => ({
      toString: () => 'http://localhost:3000/auth/sign-in?error=Invalid+OAuth+state',
    })),
  }) as any;

describe('GithubAuthController', () => {
  let controller: GithubAuthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GithubAuthController],
      providers: [
        { provide: TwentyConfigService, useValue: makeConfig() },
        { provide: AuthService, useValue: { signInUpWithSocialSso: jest.fn() } },
        { provide: DomainServerConfigService, useValue: makeDomain() },
      ],
    }).compile();

    controller = module.get(GithubAuthController);
  });

  it('redirects with an error when the state is invalid', async () => {
    const req = { query: { code: 'code-123', state: 'not-base64-json' } } as any;
    const res = { redirect: jest.fn(), status: jest.fn().mockReturnThis(), send: jest.fn() } as any;

    await controller.callback(req, res);

    expect(res.redirect).toHaveBeenCalled();
  });

  it('redirects with an error when the provider reports an error', async () => {
    const req = {
      query: { error: 'access_denied', error_description: 'User cancelled' },
    } as any;
    const res = { redirect: jest.fn(), status: jest.fn().mockReturnThis(), send: jest.fn() } as any;

    await controller.callback(req, res);

    expect(res.redirect).toHaveBeenCalled();
  });
});

describe('NotionAuthController', () => {
  let controller: NotionAuthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [NotionAuthController],
      providers: [
        { provide: TwentyConfigService, useValue: makeConfig() },
        { provide: AuthService, useValue: { signInUpWithSocialSso: jest.fn() } },
        { provide: DomainServerConfigService, useValue: makeDomain() },
      ],
    }).compile();

    controller = module.get(NotionAuthController);
  });

  it('redirects with an error when the state is invalid', async () => {
    const req = { query: { code: 'code-123', state: 'not-base64-json' } } as any;
    const res = { redirect: jest.fn(), status: jest.fn().mockReturnThis(), send: jest.fn() } as any;

    await controller.callback(req, res);

    expect(res.redirect).toHaveBeenCalled();
  });

  it('redirects with an error when code or state is missing', async () => {
    const req = { query: { code: 'code-123' } } as any;
    const res = { redirect: jest.fn(), status: jest.fn().mockReturnThis(), send: jest.fn() } as any;

    await controller.callback(req, res);

    expect(res.redirect).toHaveBeenCalled();
  });
});

describe('TwitterAuthController', () => {
  let controller: TwitterAuthController;
  let mcpOAuthStateService: any;
  let mcpOAuthService: any;
  let mcpConnectorAccountService: any;
  let secureHttpClientService: any;

  beforeEach(async () => {
    mcpOAuthStateService = {
      verifyForApp: jest.fn(() => {
        throw new Error('not connector');
      }),
    };
    mcpOAuthService = {
      exchangeCodeForTokens: jest.fn().mockResolvedValue({ accessToken: 'token' }),
    };
    mcpConnectorAccountService = {
      saveTokensForUser: jest.fn().mockResolvedValue(undefined),
    };
    secureHttpClientService = {
      getHttpClient: jest.fn(() => ({})),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TwitterAuthController],
      providers: [
        { provide: TwentyConfigService, useValue: makeConfig() },
        { provide: AuthService, useValue: { signInUpWithSocialSso: jest.fn() } },
        { provide: DomainServerConfigService, useValue: makeDomain() },
        { provide: McpConnectorOAuthService, useValue: mcpOAuthService },
        { provide: McpConnectorOAuthStateService, useValue: mcpOAuthStateService },
        { provide: McpConnectorAccountService, useValue: mcpConnectorAccountService },
        { provide: SecureHttpClientService, useValue: secureHttpClientService },
      ],
    }).compile();

    controller = module.get(TwitterAuthController);
  });

  it('redirects with an error when the state is invalid', async () => {
    const req = { query: { code: 'code-123', state: 'not-base64-json' } } as any;
    const res = { redirect: jest.fn(), status: jest.fn().mockReturnThis(), send: jest.fn() } as any;

    await controller.callback(req, res);

    expect(res.redirect).toHaveBeenCalled();
  });

  it('redirects with an error when the provider reports an error', async () => {
    const req = {
      query: { error: 'access_denied', error_description: 'User cancelled' },
    } as any;
    const res = { redirect: jest.fn(), status: jest.fn().mockReturnThis(), send: jest.fn() } as any;

    await controller.callback(req, res);

    expect(res.redirect).toHaveBeenCalled();
  });

  it('handles the MCP connector branch when state is signed', async () => {
    mcpOAuthStateService.verifyForApp.mockReturnValue({
      workspaceId: 'ws-1',
      userId: 'user-1',
      codeVerifier: 'verifier',
      returnTo: 'http://localhost:3000',
    });

    const req = { query: { code: 'code-123', state: 'signed-state' } } as any;
    const res = { redirect: jest.fn(), status: jest.fn().mockReturnThis(), send: jest.fn() } as any;

    await controller.callback(req, res);

    expect(mcpOAuthService.exchangeCodeForTokens).toHaveBeenCalled();
    expect(mcpConnectorAccountService.saveTokensForUser).toHaveBeenCalled();
    expect(res.redirect).toHaveBeenCalled();
  });
});