import {
  MCP_CONNECTOR_OAUTH_STATE_TTL_MS,
} from 'src/modules/mcp-connectors/constants/mcp-connector-oauth-state.constant';
import { McpConnectorExceptionCode } from 'src/modules/mcp-connectors/mcp-connector.exception';
import { McpConnectorOAuthStateService } from 'src/modules/mcp-connectors/services/mcp-connector-oauth-state.service';

const SUBJECT = {
  userId: 'user-1',
  workspaceId: 'workspace-1',
  appId: 'notion',
};

const NOW = 1_700_000_000_000;

// The state is the anti-forgery guard of the OAuth round trip: it must be
// bound to the user, workspace and app it was issued for, and it must expire.
describe('McpConnectorOAuthStateService', () => {
  const configService = {
    get: (key: string) => (key === 'APP_SECRET' ? 'test-secret' : undefined),
  };
  const service = new McpConnectorOAuthStateService(
    configService as never,
  );

  const expectInvalid = (fn: () => unknown) => {
    let error: unknown;

    try {
      fn();
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(Error);
    expect((error as { code?: string }).code).toBe(
      McpConnectorExceptionCode.INVALID_OAUTH_STATE,
    );
  };

  it('round-trips a state issued for the same subject', () => {
    const state = service.create({ ...SUBJECT, now: NOW });

    const parsed = service.verifyAndParse({
      state,
      ...SUBJECT,
      now: NOW + 1_000,
    });

    expect(parsed.userId).toBe(SUBJECT.userId);
    expect(parsed.workspaceId).toBe(SUBJECT.workspaceId);
    expect(parsed.appId).toBe(SUBJECT.appId);
    expect(parsed.exp).toBe(NOW + MCP_CONNECTOR_OAUTH_STATE_TTL_MS);
    expect(parsed.nonce).toBeTruthy();
  });

  it('issues a distinct state on every call', () => {
    const first = service.create({ ...SUBJECT, now: NOW });
    const second = service.create({ ...SUBJECT, now: NOW });

    expect(first).not.toBe(second);
  });

  it('rejects a tampered payload', () => {
    const state = service.create({ ...SUBJECT, now: NOW });
    const [, signature] = state.split('.');
    const forgedPayload = Buffer.from(
      JSON.stringify({ ...SUBJECT, v: 1, nonce: 'x', iat: NOW, exp: NOW + 60_000 }),
      'utf8',
    ).toString('base64url');

    expectInvalid(() =>
      service.verifyAndParse({
        state: `${forgedPayload}.${signature}`,
        ...SUBJECT,
        now: NOW,
      }),
    );
  });

  it('rejects a state verified against another user, workspace or app', () => {
    const state = service.create({ ...SUBJECT, now: NOW });

    expectInvalid(() =>
      service.verifyAndParse({ state, ...SUBJECT, userId: 'user-2', now: NOW }),
    );
    expectInvalid(() =>
      service.verifyAndParse({ state, ...SUBJECT, workspaceId: 'workspace-2', now: NOW }),
    );
    expectInvalid(() =>
      service.verifyAndParse({ state, ...SUBJECT, appId: 'gdrive', now: NOW }),
    );
  });

  it('rejects an expired state', () => {
    const state = service.create({ ...SUBJECT, now: NOW });

    expectInvalid(() =>
      service.verifyAndParse({
        state,
        ...SUBJECT,
        now: NOW + MCP_CONNECTOR_OAUTH_STATE_TTL_MS + 1,
      }),
    );
  });

  it.each([undefined, '', 'not-a-state', 'a.b.c', '.'])(
    'rejects malformed state %s',
    (state) => {
      expectInvalid(() =>
        service.verifyAndParse({
          state: state as string,
          ...SUBJECT,
          now: NOW,
        }),
      );
    },
  );

  describe('verifyForApp (public OAuth callback)', () => {
    it('accepts a valid state and returns the user and workspace from it', () => {
      const state = service.create({
        ...SUBJECT,
        codeVerifier: 'verifier-1',
        returnTo: 'https://wilenny.vercel.app',
        now: NOW,
      });

      const parsed = service.verifyForApp({
        state,
        appId: SUBJECT.appId,
        now: NOW + 1_000,
      });

      expect(parsed.userId).toBe(SUBJECT.userId);
      expect(parsed.workspaceId).toBe(SUBJECT.workspaceId);
      expect(parsed.appId).toBe(SUBJECT.appId);
      expect(parsed.codeVerifier).toBe('verifier-1');
      expect(parsed.returnTo).toBe('https://wilenny.vercel.app');
    });

    it('rejects a tampered state', () => {
      const state = service.create({ ...SUBJECT, now: NOW });
      const [encodedPayload, signature] = state.split('.');
      const forgedPayload = Buffer.from(
        JSON.stringify({
          ...SUBJECT,
          userId: 'attacker',
          v: 1,
          nonce: 'x',
          iat: NOW,
          exp: NOW + 60_000,
        }),
        'utf8',
      ).toString('base64url');

      expectInvalid(() =>
        service.verifyForApp({
          state: `${forgedPayload}.${signature}`,
          appId: SUBJECT.appId,
          now: NOW,
        }),
      );

      expectInvalid(() =>
        service.verifyForApp({
          state: `${encodedPayload}.bad-signature`,
          appId: SUBJECT.appId,
          now: NOW,
        }),
      );
    });

    it('rejects a state when the path appId does not match the state appId', () => {
      const state = service.create({ ...SUBJECT, now: NOW });

      expectInvalid(() =>
        service.verifyForApp({
          state,
          appId: 'supabase',
          now: NOW,
        }),
      );
    });

    it('rejects an expired state', () => {
      const state = service.create({ ...SUBJECT, now: NOW });

      expectInvalid(() =>
        service.verifyForApp({
          state,
          appId: SUBJECT.appId,
          now: NOW + MCP_CONNECTOR_OAUTH_STATE_TTL_MS + 1,
        }),
      );
    });
  });
});
