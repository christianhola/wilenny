import { Controller, Get, Query, Res } from '@nestjs/common';

import { type Response } from 'express';

import { getMcpConnectorProvider } from 'src/modules/mcp-connectors/providers/mcp-connector-providers.constant';

// Keeps the legacy OAuth callback URL registered in external apps such as
// Notion (https://www.nexviro.art/api/mcp/oauth/callback) working. It reads
// the app id from the signed state and forwards to the canonical callback,
// which validates the state and exchanges the code. Only known connectors
// and the internal callback path are allowed, so it cannot be an open
// redirect.
@Controller('api/mcp/oauth')
export class McpOAuthCallbackAliasController {
  @Get('callback')
  callback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Res() res: Response,
  ): void {
    const appId = this.extractAppIdFromState(state);

    if (
      typeof code !== 'string' ||
      code.length === 0 ||
      typeof state !== 'string' ||
      typeof appId !== 'string' ||
      !getMcpConnectorProvider(appId)
    ) {
      res.status(400).json({ error: 'Invalid OAuth callback' });
      return;
    }

    const params = new URLSearchParams({ code, state });

    res.redirect(302, `/mcp-connectors/${encodeURIComponent(appId)}/callback?${params.toString()}`);
  }

  private extractAppIdFromState(state: string | undefined): string | undefined {
    if (typeof state !== 'string') {
      return undefined;
    }

    const [encodedPayload] = state.split('.');

    if (!encodedPayload) {
      return undefined;
    }

    try {
      const payload = JSON.parse(
        Buffer.from(encodedPayload, 'base64url').toString('utf8'),
      ) as { appId?: unknown };

      return typeof payload.appId === 'string' ? payload.appId : undefined;
    } catch {
      return undefined;
    }
  }
}
