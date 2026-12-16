import { type EncryptedString } from 'src/engine/core-modules/secret-encryption/branded-strings/encrypted-string.type';
import { type PlaintextString } from 'src/engine/core-modules/secret-encryption/branded-strings/plaintext-string.type';
import { McpConnectorAccountService } from 'src/modules/mcp-connectors/services/mcp-connector-account.service';

// In-memory repository that honours the (workspaceId, userId, appId) scoping
// exactly like the real TypeORM calls below it. The point of this suite is
// the isolation guarantee: one person's connection is never visible to, or
// resolvable by, another person.
type Row = {
  id: string;
  workspaceId: string;
  userId: string;
  appId: string;
  accessToken: string;
  refreshToken: string | null;
  expiresAt: Date | null;
  grantedScopes: string[] | null;
  providerAccountId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

class InMemoryRepository {
  rows: Row[] = [];

  create(partial: Partial<Row>): Row {
    return {
      id: `id-${this.rows.length + 1}`,
      workspaceId: '',
      userId: '',
      appId: '',
      accessToken: '',
      refreshToken: null,
      expiresAt: null,
      grantedScopes: null,
      providerAccountId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...partial,
    } as Row;
  }

  save(row: Row): Row {
    const index = this.rows.findIndex((r) => r.id === row.id);

    if (index >= 0) {
      this.rows[index] = row;
    } else {
      this.rows.push(row);
    }

    return row;
  }

  find({ where }: { where: Partial<Row> }): Row[] {
    return this.rows.filter((row) =>
      Object.entries(where).every(
        ([key, value]) => row[key as keyof Row] === value,
      ),
    );
  }

  findOne({ where }: { where: Partial<Row> }): Row | null {
    return (
      this.rows.find((row) =>
        Object.entries(where).every(
          ([key, value]) => row[key as keyof Row] === value,
        ),
      ) ?? null
    );
  }

  delete(id: string): void {
    this.rows = this.rows.filter((row) => row.id !== id);
  }
}

// Stands in for ConnectedAccountTokenEncryptionService: same contract
// (encrypt -> enc:v2 envelope scoped to the workspace, decrypt reverses it,
// double-encryption is rejected) without needing the AES-GCM machinery.
// Encodes (not encrypts) so the stored value never contains the plaintext;
// the real AES-GCM v2 service is exercised by its own suite upstream.
const encode = (value: string) =>
  Buffer.from(value, 'utf8').toString('base64url');
const decode = (value: string) =>
  Buffer.from(value, 'base64url').toString('utf8');

const encryptionService = {
  encryptTokenPair: ({
    accessToken,
    refreshToken,
  }: {
    accessToken: PlaintextString;
    refreshToken: PlaintextString | null;
  }) => ({
    encryptedAccessToken: `enc:v2:test:${encode(accessToken as string)}` as EncryptedString,
    encryptedRefreshToken: isNonEmpty(refreshToken)
      ? (`enc:v2:test:${encode(refreshToken as string)}` as EncryptedString)
      : null,
  }),
  decrypt: ({ ciphertext }: { ciphertext: EncryptedString }) =>
    decode(ciphertext.replace('enc:v2:test:', '')) as PlaintextString,
};

const isNonEmpty = (value: string | null) =>
  value !== null && value !== undefined && value !== '';

const oauthService = {
  refreshAccessToken: jest.fn(),
};

const tokens = (suffix: string) => ({
  accessToken: `access-${suffix}`,
  refreshToken: `refresh-${suffix}`,
  expiresInSeconds: 3600,
  scopes: ['default'],
  providerAccountId: null,
});

const WORKSPACE = 'workspace-1';
const USER_A = 'user-a';
const USER_B = 'user-b';

const buildService = () => {
  const repository = new InMemoryRepository();
  const dataSource = {
    query: jest.fn().mockResolvedValue([]),
  } as never;
  const service = new McpConnectorAccountService(
    dataSource,
    repository as never,
    encryptionService as never,
    oauthService as never,
  );

  return { repository, service };
};

describe('McpConnectorAccountService — per-person isolation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('stores tokens only as ciphertext', async () => {
    const { repository, service } = buildService();

    await service.saveTokensForUser({
      workspaceId: WORKSPACE,
      userId: USER_A,
      appId: 'notion',
      tokens: tokens('a'),
    });

    const [row] = repository.rows;

    expect(row?.accessToken).toContain('enc:v2:');
    expect(row?.accessToken).not.toContain('access-a');
    expect(row?.refreshToken).toContain('enc:v2:');
    expect(row?.refreshToken).not.toContain('refresh-a');
  });

  it("lists only the caller's own connections", async () => {
    const { service } = buildService();

    await service.saveTokensForUser({
      workspaceId: WORKSPACE,
      userId: USER_A,
      appId: 'notion',
      tokens: tokens('a'),
    });
    await service.saveTokensForUser({
      workspaceId: WORKSPACE,
      userId: USER_B,
      appId: 'gdrive',
      tokens: tokens('b'),
    });

    const mineA = await service.listForUser({
      workspaceId: WORKSPACE,
      userId: USER_A,
    });
    const mineB = await service.listForUser({
      workspaceId: WORKSPACE,
      userId: USER_B,
    });
    const otherWorkspace = await service.listForUser({
      workspaceId: 'workspace-2',
      userId: USER_A,
    });

    expect(mineA.map((c) => c.appId)).toEqual(['notion']);
    expect(mineB.map((c) => c.appId)).toEqual(['gdrive']);
    expect(otherWorkspace).toEqual([]);
    // The public view never carries token material.
    expect(mineA[0]).not.toHaveProperty('accessToken');
    expect(mineA[0]).not.toHaveProperty('refreshToken');
  });

  it("never resolves another person's token", async () => {
    const { service } = buildService();

    await service.saveTokensForUser({
      workspaceId: WORKSPACE,
      userId: USER_A,
      appId: 'notion',
      tokens: tokens('a'),
    });

    await expect(
      service.findForUser({
        workspaceId: WORKSPACE,
        userId: USER_B,
        appId: 'notion',
      }),
    ).resolves.toBeNull();

    await expect(
      service.resolveAccessTokenForUser({
        workspaceId: WORKSPACE,
        userId: USER_B,
        appId: 'notion',
        provider: {} as never,
        httpClient: {} as never,
      }),
    ).rejects.toThrowError(/No notion connection/);
  });

  it('resolves only the owner token for the owner', async () => {
    const { service } = buildService();

    await service.saveTokensForUser({
      workspaceId: WORKSPACE,
      userId: USER_A,
      appId: 'notion',
      tokens: tokens('a'),
    });
    await service.saveTokensForUser({
      workspaceId: WORKSPACE,
      userId: USER_B,
      appId: 'notion',
      tokens: tokens('b'),
    });

    await expect(
      service.resolveAccessTokenForUser({
        workspaceId: WORKSPACE,
        userId: USER_A,
        appId: 'notion',
        provider: {} as never,
        httpClient: {} as never,
      }),
    ).resolves.toBe('access-a');
    await expect(
      service.resolveAccessTokenForUser({
        workspaceId: WORKSPACE,
        userId: USER_B,
        appId: 'notion',
        provider: {} as never,
        httpClient: {} as never,
      }),
    ).resolves.toBe('access-b');
  });

  it('deletes only the caller row', async () => {
    const { repository, service } = buildService();

    await service.saveTokensForUser({
      workspaceId: WORKSPACE,
      userId: USER_A,
      appId: 'notion',
      tokens: tokens('a'),
    });
    await service.saveTokensForUser({
      workspaceId: WORKSPACE,
      userId: USER_B,
      appId: 'notion',
      tokens: tokens('b'),
    });

    await expect(
      service.deleteForUser({
        workspaceId: WORKSPACE,
        userId: USER_A,
        appId: 'notion',
      }),
    ).resolves.toBe(true);

    expect(repository.rows.map((r) => r.userId)).toEqual([USER_B]);

    await expect(
      service.deleteForUser({
        workspaceId: WORKSPACE,
        userId: USER_A,
        appId: 'notion',
      }),
    ).resolves.toBe(false);
  });
});
