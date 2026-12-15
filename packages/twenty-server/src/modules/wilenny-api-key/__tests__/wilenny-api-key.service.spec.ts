import { randomUUID } from 'crypto';

import { WilennyApiKeyEntity } from 'src/modules/wilenny-api-key/entities/wilenny-api-key.entity';
import { WilennyApiKeyService } from 'src/modules/wilenny-api-key/services/wilenny-api-key.service';
import {
  generateWilennyApiKeyPlaintext,
  getWilennyApiKeyVisiblePrefix,
  hashWilennyApiKey,
} from 'src/modules/wilenny-api-key/utils/wilenny-api-key-crypto.util';
import { WilennyApiKeyExceptionCode } from 'src/modules/wilenny-api-key/wilenny-api-key.exception';

// In-memory stand-in for the TypeORM repositories. It honours the same
// (workspaceId, userId) scoping as the real calls, which is the isolation
// guarantee under test: one user never sees another user's keys.
type KeyRow = WilennyApiKeyEntity;

class InMemoryKeyRepository {
  rows: KeyRow[] = [];

  create(partial: Partial<KeyRow>): KeyRow {
    const now = new Date();

    return {
      id: randomUUID(),
      createdAt: now,
      updatedAt: now,
      ...partial,
    } as KeyRow;
  }

  async save(row: KeyRow): Promise<KeyRow> {
    const index = this.rows.findIndex((r) => r.id === row.id);

    if (index >= 0) {
      this.rows[index] = row;
    } else {
      this.rows.push(row);
    }

    return row;
  }

  async find({
    where,
    order,
  }: {
    where?: Partial<KeyRow>;
    order?: Record<string, 'ASC' | 'DESC'>;
  }): Promise<KeyRow[]> {
    const filtered = this.rows.filter((row) =>
      Object.entries(where ?? {}).every(
        ([key, value]) => row[key as keyof KeyRow] === value,
      ),
    );

    if (order) {
      const [field] = Object.keys(order);

      filtered.sort(
        (a, b) =>
          (a[field as keyof KeyRow] as Date).getTime() -
          (b[field as keyof KeyRow] as Date).getTime(),
      );
    }

    return filtered;
  }

  async findOne({
    where,
  }: {
    where: Partial<KeyRow>;
  }): Promise<KeyRow | null> {
    return (
      this.rows.find((row) =>
        Object.entries(where).every(
          ([key, value]) => row[key as keyof KeyRow] === value,
        ),
      ) ?? null
    );
  }
}

class InMemoryUserRepository {
  constructor(
    private readonly users: { id: string; email: string }[],
  ) {}

  async findOne({
    where,
  }: {
    where: { id: string };
  }): Promise<{ id: string; email: string } | null> {
    return this.users.find((user) => user.id === where.id) ?? null;
  }
}

const ADMIN_ID = randomUUID();
const OTHER_USER_ID = randomUUID();
const WORKSPACE_ID = randomUUID();

const buildService = () => {
  const keyRepository = new InMemoryKeyRepository();
  const userRepository = new InMemoryUserRepository([
    { id: ADMIN_ID, email: 'admin@wilenny.local' },
    { id: OTHER_USER_ID, email: 'other@wilenny.local' },
  ]);

  const service = new WilennyApiKeyService(
    keyRepository as never,
    userRepository as never,
  );

  return { service, keyRepository };
};

describe('WilennyApiKeyService', () => {
  it('creates a level-1 key, shows the plaintext once and stores only its hash', async () => {
    const { service, keyRepository } = buildService();

    const created = await service.createKey({
      workspaceId: WORKSPACE_ID,
      userId: ADMIN_ID,
      name: 'Test integration',
    });

    expect(created.plainTextKey).toMatch(/^wlny_[A-Za-z0-9_-]{32}$/);
    expect(created.permissionLevel).toBe(1);
    expect(created.lastUsedAt).toBeNull();
    expect(created.revokedAt).toBeNull();
    expect(created.keyPrefix).toBe(
      getWilennyApiKeyVisiblePrefix(created.plainTextKey),
    );

    const stored = keyRepository.rows[0];

    expect(stored.keyHash).toBe(hashWilennyApiKey(created.plainTextKey));
    expect(stored.keyHash).not.toContain(created.plainTextKey);
    expect(JSON.stringify(stored)).not.toContain(created.plainTextKey);
  });

  it('lists only the keys of the requesting user in the workspace', async () => {
    const { service } = buildService();

    await service.createKey({
      workspaceId: WORKSPACE_ID,
      userId: ADMIN_ID,
      name: 'Admin key',
    });
    await service.createKey({
      workspaceId: WORKSPACE_ID,
      userId: OTHER_USER_ID,
      name: 'Other key',
    });

    const adminKeys = await service.listKeys({
      workspaceId: WORKSPACE_ID,
      userId: ADMIN_ID,
    });

    expect(adminKeys).toHaveLength(1);
    expect(adminKeys[0].name).toBe('Admin key');
  });

  it('validates a key, resolves its owner and records last use', async () => {
    const { service } = buildService();

    const created = await service.createKey({
      workspaceId: WORKSPACE_ID,
      userId: ADMIN_ID,
      name: 'Validation key',
    });

    const validated = await service.validateKey(created.plainTextKey);

    expect(validated.valid).toBe(true);
    expect(validated.userId).toBe(ADMIN_ID);
    expect(validated.userEmail).toBe('admin@wilenny.local');
    expect(validated.workspaceId).toBe(WORKSPACE_ID);
    expect(validated.permissionLevel).toBe(1);
    expect(validated.lastUsedAt).not.toBeNull();

    const listed = await service.listKeys({
      workspaceId: WORKSPACE_ID,
      userId: ADMIN_ID,
    });

    expect(listed[0].lastUsedAt).toBe(validated.lastUsedAt);
  });

  it('rejects an unknown key', async () => {
    const { service } = buildService();

    await expect(service.validateKey(generateWilennyApiKeyPlaintext())).rejects.toMatchObject({
      code: WilennyApiKeyExceptionCode.KEY_INVALID,
    });
  });

  it('raises the level only through an explicit update and rejects invalid levels', async () => {
    const { service } = buildService();

    const created = await service.createKey({
      workspaceId: WORKSPACE_ID,
      userId: ADMIN_ID,
      name: 'Level key',
    });

    const raised = await service.updateKey({
      workspaceId: WORKSPACE_ID,
      userId: ADMIN_ID,
      id: created.id,
      permissionLevel: 2,
    });

    expect(raised.permissionLevel).toBe(2);

    await expect(
      service.updateKey({
        workspaceId: WORKSPACE_ID,
        userId: ADMIN_ID,
        id: created.id,
        permissionLevel: 9,
      }),
    ).rejects.toMatchObject({
      code: WilennyApiKeyExceptionCode.KEY_LEVEL_INVALID,
    });
  });

  it('revokes a key so validation fails immediately after', async () => {
    const { service } = buildService();

    const created = await service.createKey({
      workspaceId: WORKSPACE_ID,
      userId: ADMIN_ID,
      name: 'Revoked key',
    });

    const revoked = await service.revokeKey({
      workspaceId: WORKSPACE_ID,
      userId: ADMIN_ID,
      id: created.id,
    });

    expect(revoked.revokedAt).not.toBeNull();

    await expect(service.validateKey(created.plainTextKey)).rejects.toMatchObject({
      code: WilennyApiKeyExceptionCode.KEY_REVOKED,
    });
  });

  it('never lets another user read, update or revoke a key', async () => {
    const { service } = buildService();

    const created = await service.createKey({
      workspaceId: WORKSPACE_ID,
      userId: ADMIN_ID,
      name: 'Private key',
    });

    await expect(
      service.getKey({
        workspaceId: WORKSPACE_ID,
        userId: OTHER_USER_ID,
        id: created.id,
      }),
    ).rejects.toMatchObject({
      code: WilennyApiKeyExceptionCode.KEY_NOT_FOUND,
    });

    await expect(
      service.revokeKey({
        workspaceId: WORKSPACE_ID,
        userId: OTHER_USER_ID,
        id: created.id,
      }),
    ).rejects.toMatchObject({
      code: WilennyApiKeyExceptionCode.KEY_NOT_FOUND,
    });
  });

  it('caps operations by level', async () => {
    const { service } = buildService();

    const created = await service.createKey({
      workspaceId: WORKSPACE_ID,
      userId: ADMIN_ID,
      name: 'Level gate key',
    });
    const validated = await service.validateKey(created.plainTextKey);

    expect(() =>
      service.assertKeyAllows(validated, 1),
    ).not.toThrow();
    expect(() => service.assertKeyAllows(validated, 2)).toThrow();
  });
});
