import { createHmac, randomUUID, timingSafeEqual } from 'crypto';

import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import {
  MCP_CONNECTOR_OAUTH_STATE_SCOPE,
  MCP_CONNECTOR_OAUTH_STATE_TTL_MS,
  MCP_CONNECTOR_OAUTH_STATE_VERSION,
} from 'src/modules/mcp-connectors/constants/mcp-connector-oauth-state.constant';
import { McpConnectorExceptionCode } from 'src/modules/mcp-connectors/mcp-connector.exception';
import { McpConnectorException } from 'src/modules/mcp-connectors/mcp-connector.exception';

export type McpConnectorOAuthStatePayload = {
  v: number;
  userId: string;
  workspaceId: string;
  appId: string;
  nonce: string;
  iat: number;
  exp: number;
  // PKCE verifier, kept server-side inside the signed state (never in the URL).
  codeVerifier?: string;
  // Origin to redirect back to after the OAuth callback (e.g. a Vercel
  // preview URL). Validated when issued and when consumed.
  returnTo?: string;
};

const base64UrlEncode = (value: string): string =>
  Buffer.from(value, 'utf8').toString('base64url');

const base64UrlDecode = (value: string): string =>
  Buffer.from(value, 'base64url').toString('utf8');

// Anti-forgery state for the OAuth round trip. It is an HMAC-signed, expiring
// token bound to the user, workspace and app it was issued for. Validation
// checks signature, expiry and subject match, nothing else passes.
@Injectable()
export class McpConnectorOAuthStateService {
  constructor(private readonly twentyConfigService: TwentyConfigService) {}

  create({
    userId,
    workspaceId,
    appId,
    codeVerifier,
    returnTo,
    now = Date.now(),
  }: {
    userId: string;
    workspaceId: string;
    appId: string;
    codeVerifier?: string;
    returnTo?: string;
    now?: number;
  }): string {
    const payload: McpConnectorOAuthStatePayload = {
      v: MCP_CONNECTOR_OAUTH_STATE_VERSION,
      userId,
      workspaceId,
      appId,
      nonce: randomUUID(),
      iat: now,
      exp: now + MCP_CONNECTOR_OAUTH_STATE_TTL_MS,
      codeVerifier,
      returnTo,
    };
    const encodedPayload = base64UrlEncode(JSON.stringify(payload));

    return `${encodedPayload}.${this.sign(encodedPayload)}`;
  }

  // Verifies signature, version and expiry, then checks that the state was
  // issued for the given app. Used by the public callback, which has no
  // session and reads the user and workspace from the state itself.
  verifyForApp({
    state,
    appId,
    now = Date.now(),
  }: {
    state: string;
    appId: string;
    now?: number;
  }): McpConnectorOAuthStatePayload {
    const payload = this.decodeAndVerify(state, now);

    if (payload.appId !== appId) {
      throw this.invalidStateError();
    }

    return payload;
  }

  verifyAndParse({
    state,
    userId,
    workspaceId,
    appId,
    now = Date.now(),
  }: {
    state: string;
    userId: string;
    workspaceId: string;
    appId: string;
    now?: number;
  }): McpConnectorOAuthStatePayload {
    const payload = this.decodeAndVerify(state, now);

    if (
      payload.userId !== userId ||
      payload.workspaceId !== workspaceId ||
      payload.appId !== appId
    ) {
      throw this.invalidStateError();
    }

    return payload;
  }

  private decodeAndVerify(
    state: string,
    now: number,
  ): McpConnectorOAuthStatePayload {
    const parts = state?.split('.');

    if (!parts || parts.length !== 2 || !parts[0] || !parts[1]) {
      throw this.invalidStateError();
    }

    const [encodedPayload, signature] = parts;

    if (!this.signaturesMatch(encodedPayload, signature)) {
      throw this.invalidStateError();
    }

    let payload: McpConnectorOAuthStatePayload;

    try {
      payload = JSON.parse(
        base64UrlDecode(encodedPayload),
      ) as McpConnectorOAuthStatePayload;
    } catch {
      throw this.invalidStateError();
    }

    if (
      payload.v !== MCP_CONNECTOR_OAUTH_STATE_VERSION ||
      typeof payload.userId !== 'string' ||
      payload.userId.length === 0 ||
      typeof payload.workspaceId !== 'string' ||
      payload.workspaceId.length === 0 ||
      typeof payload.appId !== 'string' ||
      payload.appId.length === 0 ||
      !isDefined(payload.exp) ||
      payload.exp <= now ||
      !isDefined(payload.iat) ||
      payload.iat > now
    ) {
      throw this.invalidStateError();
    }

    return payload;
  }

  private invalidStateError(): McpConnectorException {
    return new McpConnectorException(
      'Invalid or expired OAuth state',
      McpConnectorExceptionCode.INVALID_OAUTH_STATE,
    );
  }

  private sign(encodedPayload: string): string {
    return createHmac('sha256', this.resolveSigningSecret())
      .update(`${MCP_CONNECTOR_OAUTH_STATE_SCOPE}.${encodedPayload}`)
      .digest('base64url');
  }

  private signaturesMatch(encodedPayload: string, signature: string): boolean {
    const expected = Buffer.from(this.sign(encodedPayload), 'utf8');
    const received = Buffer.from(signature, 'utf8');

    return (
      expected.length === received.length &&
      timingSafeEqual(expected, received)
    );
  }

  private resolveSigningSecret(): string {
    const secret =
      this.twentyConfigService.get('ENCRYPTION_KEY') ||
      this.twentyConfigService.get('APP_SECRET');

    if (!secret) {
      throw new McpConnectorException(
        'No signing secret configured: set ENCRYPTION_KEY (or APP_SECRET).',
        McpConnectorExceptionCode.CONNECTOR_NOT_CONFIGURED,
      );
    }

    return secret;
  }
}
