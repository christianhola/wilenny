import {
  Controller,
  Get,
  Req,
  Res,
} from '@nestjs/common';

import { Response, Request } from 'express';
import { ApiPath } from 'twenty-shared/types';
import { AppPath } from 'twenty-shared/types';
import { isNonEmptyString } from '@sniptt/guards';

import { AuthService } from 'src/engine/core-modules/auth/services/auth.service';
import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';
import { McpConnectorOAuthService } from 'src/modules/mcp-connectors/services/mcp-connector-oauth.service';
import { McpConnectorOAuthStateService } from 'src/modules/mcp-connectors/services/mcp-connector-oauth-state.service';
import { getMcpConnectorProvider } from 'src/modules/mcp-connectors/providers/mcp-connector-providers.constant';
import { buildMcpConnectorFrontRedirect } from 'src/modules/mcp-connectors/utils/mcp-connector-redirect.util';
import { AuthProviderEnum } from 'src/engine/core-modules/workspace/types/workspace.type';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';

const encodeState = (value: Record<string, unknown>): string =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

const decodeState = (value: string): Record<string, unknown> | null => {
  try {
    const parsed = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
};

const generateCodeVerifier = (): string => {
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  let result = '';
  for (let i = 0; i < 64; i += 1) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

const codeChallengeFor = async (verifier: string): Promise<string> => {
  const crypto = await import('node:crypto');
  return crypto
    .createHash('sha256')
    .update(verifier)
    .digest('base64url');
};

@Controller(`${ApiPath.Auth}/github`)
export class GithubAuthController {
  constructor(
    private readonly twentyConfigService: TwentyConfigService,
    private readonly authService: AuthService,
    private readonly domainServerConfigService: DomainServerConfigService,
  ) {}

  @Get()
  async start(@Req() req: Request, @Res() res: Response) {
    const clientId =
      this.twentyConfigService.get('AUTH_GITHUB_CLIENT_ID' as any) ||
      this.twentyConfigService.get('GITHUB_CLIENT_ID' as any);
    if (!isNonEmptyString(clientId)) {
      return res.status(503).send('GitHub auth is not configured');
    }
    const clientSecret =
      this.twentyConfigService.get('AUTH_GITHUB_CLIENT_SECRET' as any) ||
      this.twentyConfigService.get('GITHUB_CLIENT_SECRET' as any);
    if (!isNonEmptyString(clientSecret)) {
      return res.status(503).send('GitHub auth is not configured');
    }

    const redirectUri = `${this.twentyConfigService.get('SERVER_URL')}/auth/github/redirect`;
    const state = encodeState({
      workspaceInviteHash: req.query.workspaceInviteHash,
      workspaceId: req.query.workspaceId,
      billingCheckoutSessionState: req.query.billingCheckoutSessionState,
      action: req.query.action,
      locale: req.query.locale,
      returnToPath: req.query.returnToPath,
    });

    const url = new URL('https://github.com/login/oauth/authorize');
    url.searchParams.set('client_id', clientId);
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('scope', 'read:user user:email');
    url.searchParams.set('state', state);

    return res.redirect(url.toString());
  }

  @Get('redirect')
  async callback(@Req() req: Request, @Res() res: Response) {
    try {
      const providerError = req.query.error as string | undefined;
      if (isNonEmptyString(providerError)) {
        const description = req.query.error_description as string | undefined;
        throw new Error(
          isNonEmptyString(description)
            ? description
            : 'Login was cancelled or denied',
        );
      }

      const code = req.query.code as string | undefined;
      const stateRaw = req.query.state as string | undefined;
      if (!isNonEmptyString(code) || !isNonEmptyString(stateRaw)) {
        throw new Error('Missing OAuth code or state');
      }

      const state = decodeState(stateRaw);
      if (!state) {
        throw new Error('Invalid OAuth state');
      }
      const clientId =
      this.twentyConfigService.get('AUTH_GITHUB_CLIENT_ID' as any) ||
      this.twentyConfigService.get('GITHUB_CLIENT_ID' as any);
      const clientSecret =
      this.twentyConfigService.get('AUTH_GITHUB_CLIENT_SECRET' as any) ||
      this.twentyConfigService.get('GITHUB_CLIENT_SECRET' as any);
      const redirectUri = `${this.twentyConfigService.get('SERVER_URL')}/auth/github/redirect`;

      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri: redirectUri,
        }),
      });
      const tokenData = (await tokenRes.json()) as {
        access_token?: string;
      };
      if (!isNonEmptyString(tokenData.access_token)) {
        throw new Error('GitHub token exchange failed');
      }

      const profileRes = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          'User-Agent': 'wilenny',
        },
      });
      const profile = (await profileRes.json()) as {
        name?: string;
        login?: string;
        email?: string | null;
        avatar_url?: string | null;
      };

      let email = profile.email;
      if (!isNonEmptyString(email)) {
        const emailsRes = await fetch('https://api.github.com/user/emails', {
          headers: {
            Authorization: `Bearer ${tokenData.access_token}`,
            'User-Agent': 'wilenny',
          },
        });
        const emails = (await emailsRes.json()) as Array<{
          email: string;
          primary: boolean;
          verified: boolean;
        }>;
        const primary =
          emails.find((item) => item.primary && item.verified) ||
          emails.find((item) => item.verified);
        email = primary?.email;
      }

      if (!isNonEmptyString(email)) {
        throw new Error('GitHub account has no verified email');
      }

      const nameSource = profile.name || profile.login || '';
      const parts = nameSource.trim().split(/\s+/).filter(Boolean);
      const firstName = parts[0] || profile.login || 'GitHub';
      const lastName = parts.slice(1).join(' ');

      const redirectUrl = await this.authService.signInUpWithSocialSso(
        {
          firstName,
          lastName,
          email,
          picture: profile.avatar_url ?? null,
          workspaceInviteHash: state.workspaceInviteHash as string | undefined,
          workspaceId: state.workspaceId as string | undefined,
          billingCheckoutSessionState: state.billingCheckoutSessionState as
            | string
            | undefined,
          action:
            (state.action as
              | 'create-new-workspace'
              | 'list-available-workspaces'
              | 'join-workspace') ?? 'list-available-workspaces',
          locale: state.locale as string | undefined,
          returnToPath: state.returnToPath as string | undefined,
        },
        AuthProviderEnum.GitHub,
      );

      return res.redirect(redirectUrl);
    } catch (error) {
      const url = this.domainServerConfigService.buildBaseUrl({
        pathname: AppPath.SignInUp,
        searchParams: {
          error:
            error instanceof Error ? error.message : 'GitHub login failed',
        },
      });
      return res.redirect(url.toString());
    }
  }
}

@Controller(`${ApiPath.Auth}/notion`)
export class NotionAuthController {
  constructor(
    private readonly twentyConfigService: TwentyConfigService,
    private readonly authService: AuthService,
    private readonly domainServerConfigService: DomainServerConfigService,
  ) {}

  @Get()
  async start(@Req() req: Request, @Res() res: Response) {
    const clientId =
      this.twentyConfigService.get('AUTH_NOTION_CLIENT_ID' as any) ||
      this.twentyConfigService.get('NOTION_CLIENT_ID' as any);
    const clientSecret =
      this.twentyConfigService.get('AUTH_NOTION_CLIENT_SECRET' as any) ||
      this.twentyConfigService.get('NOTION_CLIENT_SECRET' as any);
    if (!isNonEmptyString(clientId) || !isNonEmptyString(clientSecret)) {
      return res.status(503).send('Notion auth is not configured');
    }

    const redirectUri = `${this.twentyConfigService.get('SERVER_URL')}/auth/notion/redirect`;
    const state = encodeState({
      workspaceInviteHash: req.query.workspaceInviteHash,
      workspaceId: req.query.workspaceId,
      billingCheckoutSessionState: req.query.billingCheckoutSessionState,
      action: req.query.action,
      locale: req.query.locale,
      returnToPath: req.query.returnToPath,
    });

    const url = new URL('https://api.notion.com/v1/oauth/authorize');
    url.searchParams.set('client_id', clientId);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('owner', 'user');
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('state', state);

    return res.redirect(url.toString());
  }

  @Get('redirect')
  async callback(@Req() req: Request, @Res() res: Response) {
    try {
      const code = req.query.code as string | undefined;
      const stateRaw = req.query.state as string | undefined;
      if (!isNonEmptyString(code) || !isNonEmptyString(stateRaw)) {
        throw new Error('Missing OAuth code or state');
      }
      const state = decodeState(stateRaw);

      const clientId =
      this.twentyConfigService.get('AUTH_NOTION_CLIENT_ID' as any) ||
      this.twentyConfigService.get('NOTION_CLIENT_ID' as any);
      const clientSecret =
      this.twentyConfigService.get('AUTH_NOTION_CLIENT_SECRET' as any) ||
      this.twentyConfigService.get('NOTION_CLIENT_SECRET' as any);
      const redirectUri = `${this.twentyConfigService.get('SERVER_URL')}/auth/notion/redirect`;

      const tokenRes = await fetch('https://api.notion.com/v1/oauth/token', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri,
        }),
      });
      const tokenData = (await tokenRes.json()) as { access_token?: string };
      if (!isNonEmptyString(tokenData.access_token)) {
        throw new Error('Notion token exchange failed');
      }

      const profileRes = await fetch('https://api.notion.com/v1/users/me', {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          'Notion-Version': '2022-06-28',
        },
      });
      const profile = (await profileRes.json()) as {
        name?: string;
        person?: { email?: string };
        avatar_url?: string;
      };

      const email = profile.person?.email;
      if (!isNonEmptyString(email)) {
        throw new Error('Notion account has no email');
      }

      const nameSource = profile.name || '';
      const parts = nameSource.trim().split(/\s+/).filter(Boolean);
      const firstName = parts[0] || 'Notion';
      const lastName = parts.slice(1).join(' ');

      const redirectUrl = await this.authService.signInUpWithSocialSso(
        {
          firstName,
          lastName,
          email,
          picture: profile.avatar_url ?? null,
          workspaceInviteHash: state.workspaceInviteHash as string | undefined,
          workspaceId: state.workspaceId as string | undefined,
          billingCheckoutSessionState: state.billingCheckoutSessionState as
            | string
            | undefined,
          action:
            (state.action as
              | 'create-new-workspace'
              | 'list-available-workspaces'
              | 'join-workspace') ?? 'list-available-workspaces',
          locale: state.locale as string | undefined,
          returnToPath: state.returnToPath as string | undefined,
        },
        AuthProviderEnum.Notion,
      );

      return res.redirect(redirectUrl);
    } catch (error) {
      const url = this.domainServerConfigService.buildBaseUrl({
        pathname: AppPath.SignInUp,
        searchParams: {
          error:
            error instanceof Error ? error.message : 'Notion login failed',
        },
      });
      return res.redirect(url.toString());
    }
  }
}

@Controller(`${ApiPath.Auth}/twitter`)
export class TwitterAuthController {
  constructor(
    private readonly twentyConfigService: TwentyConfigService,
    private readonly authService: AuthService,
    private readonly domainServerConfigService: DomainServerConfigService,
    private readonly mcpOAuthService: McpConnectorOAuthService,
    private readonly mcpOAuthStateService: McpConnectorOAuthStateService,
    private readonly mcpConnectorAccountService: McpConnectorAccountService,
    private readonly secureHttpClientService: SecureHttpClientService,
  ) {}

  @Get()
  async start(@Req() req: Request, @Res() res: Response) {
    const clientId = this.twentyConfigService.get('AUTH_TWITTER_CLIENT_ID' as any);
    const clientSecret = this.twentyConfigService.get(
      'AUTH_TWITTER_CLIENT_SECRET' as any,
    );
    if (!isNonEmptyString(clientId) || !isNonEmptyString(clientSecret)) {
      return res.status(503).send('Twitter auth is not configured');
    }

    const redirectUri = `${this.twentyConfigService.get('SERVER_URL')}/auth/twitter/redirect`;
    const codeVerifier = generateCodeVerifier();
    const codeChallenge = await codeChallengeFor(codeVerifier);

    const state = encodeState({
      workspaceInviteHash: req.query.workspaceInviteHash,
      workspaceId: req.query.workspaceId,
      billingCheckoutSessionState: req.query.billingCheckoutSessionState,
      action: req.query.action,
      locale: req.query.locale,
      returnToPath: req.query.returnToPath,
      codeVerifier,
    });

    const url = new URL('https://twitter.com/i/oauth2/authorize');
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('client_id', clientId);
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('scope', 'tweet.read users.read offline.access');
    url.searchParams.set('state', state);
    url.searchParams.set('code_challenge', codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');

    return res.redirect(url.toString());
  }

  @Get('redirect')
  async callback(@Req() req: Request, @Res() res: Response) {
    try {
      const providerError = req.query.error as string | undefined;
      if (isNonEmptyString(providerError)) {
        const description = req.query.error_description as string | undefined;
        throw new Error(
          isNonEmptyString(description)
            ? description
            : 'Login was cancelled or denied',
        );
      }

      const code = req.query.code as string | undefined;
      const stateRaw = req.query.state as string | undefined;
      if (!isNonEmptyString(code) || !isNonEmptyString(stateRaw)) {
        throw new Error('Missing OAuth code or state');
      }

      // Distinguish a signed connector state from a normal login state.
      let connectorState: any;
      try {
        connectorState = this.mcpOAuthStateService?.verifyForApp?.({
          state: stateRaw,
          appId: 'twitter',
        });
      } catch {
        connectorState = undefined;
      }

      if (connectorState) {
        const provider = getMcpConnectorProvider('twitter');
        const redirectUri = `${this.twentyConfigService.get('SERVER_URL')}/auth/twitter/redirect`;
        const httpClient = this.secureHttpClientService.getHttpClient(undefined, {
          workspaceId: connectorState.workspaceId,
          userId: connectorState.userId,
          source: 'mcp-connector',
        });
        const tokens = await this.mcpOAuthService.exchangeCodeForTokens({
          provider,
          code,
          redirectUri,
          httpClient,
          workspaceId: connectorState.workspaceId,
          codeVerifier: connectorState.codeVerifier,
        });
        await this.mcpConnectorAccountService.saveTokensForUser({
          workspaceId: connectorState.workspaceId,
          userId: connectorState.userId,
          appId: 'twitter',
          tokens,
        });
        const frontRedirect = buildMcpConnectorFrontRedirect(
          this.twentyConfigService,
          {
            appId: 'twitter',
            connected: true,
            origin: connectorState.returnTo,
          },
        );
        return res.redirect(frontRedirect);
      }

      const state = decodeState(stateRaw);
      if (!state) {
        throw new Error('Invalid OAuth state');
      }
      const codeVerifier = state.codeVerifier as string | undefined;
      if (!isNonEmptyString(codeVerifier)) {
        throw new Error('Missing PKCE code verifier');
      }

      const clientId = this.twentyConfigService.get('AUTH_TWITTER_CLIENT_ID' as any);
      const clientSecret = this.twentyConfigService.get(
        'AUTH_TWITTER_CLIENT_SECRET' as any,
      );
      const redirectUri = `${this.twentyConfigService.get('SERVER_URL')}/auth/twitter/redirect`;

      const tokenRes = await fetch('https://api.twitter.com/2/oauth2/token', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri,
          code_verifier: codeVerifier,
        }).toString(),
      });
      const tokenData = (await tokenRes.json()) as { access_token?: string };
      if (!isNonEmptyString(tokenData.access_token)) {
        throw new Error('Twitter token exchange failed');
      }

      const profileRes = await fetch(
        'https://api.twitter.com/2/users/me?user.fields=profile_image_url,confirmed_email,username,name',
        {
          headers: {
            Authorization: `Bearer ${tokenData.access_token}`,
          },
        },
      );
      const profileJson = (await profileRes.json()) as {
        data?: {
          name?: string;
          username?: string;
          profile_image_url?: string;
          confirmed_email?: string;
        };
      };
      const data = profileJson.data;
      if (!data) {
        throw new Error('Twitter profile fetch failed');
      }

      const email = isNonEmptyString(data.confirmed_email)
        ? data.confirmed_email
        : `${data.username}@x.com`;

      const nameSource = data.name || data.username || '';
      const parts = nameSource.trim().split(/\s+/).filter(Boolean);
      const firstName = parts[0] || data.username || 'Twitter';
      const lastName = parts.slice(1).join(' ');

      const redirectUrl = await this.authService.signInUpWithSocialSso(
        {
          firstName,
          lastName,
          email,
          picture: data.profile_image_url ?? null,
          workspaceInviteHash: state.workspaceInviteHash as string | undefined,
          workspaceId: state.workspaceId as string | undefined,
          billingCheckoutSessionState: state.billingCheckoutSessionState as
            | string
            | undefined,
          action:
            (state.action as
              | 'create-new-workspace'
              | 'list-available-workspaces'
              | 'join-workspace') ?? 'list-available-workspaces',
          locale: state.locale as string | undefined,
          returnToPath: state.returnToPath as string | undefined,
        },
        AuthProviderEnum.Twitter,
      );

      return res.redirect(redirectUrl);
    } catch (error) {
      const url = this.domainServerConfigService.buildBaseUrl({
        pathname: AppPath.SignInUp,
        searchParams: {
          error:
            error instanceof Error ? error.message : 'Twitter login failed',
        },
      });
      return res.redirect(url.toString());
    }
  }
}