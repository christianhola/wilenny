import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { WilennyApiKeyEntity } from 'src/modules/wilenny-api-key/entities/wilenny-api-key.entity';
import {
  WilennyApiKeyException,
  WilennyApiKeyExceptionCode,
} from 'src/modules/wilenny-api-key/wilenny-api-key.exception';
import {
  generateWilennyApiKeyPlaintext,
  getWilennyApiKeyVisiblePrefix,
  hashWilennyApiKey,
  hashesEqual,
  isWilennyApiKeyFormatValid,
} from 'src/modules/wilenny-api-key/utils/wilenny-api-key-crypto.util';

export type WilennyApiKeyView = {
  id: string;
  name: string;
  keyPrefix: string;
  permissionLevel: number;
  userId: string;
  workspaceId: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreatedWilennyApiKey = WilennyApiKeyView & {
  // Shown ONCE at creation. Never stored, never returned again.
  plainTextKey: string;
};

export type ValidatedWilennyApiKey = {
  valid: true;
  keyId: string;
  name: string;
  keyPrefix: string;
  permissionLevel: number;
  userId: string;
  userEmail: string;
  workspaceId: string;
  lastUsedAt: string | null;
};

type KeySubject = {
  workspaceId: string;
  userId: string;
};

// Wilenny API keys (pieza 11b).
//
// - Only the SHA-256 hash is stored; the plaintext is returned once.
// - Keys are born at level 1 (read-only). Raising to level 2 or 3 is an
//   explicit update and is written to the server log.
// - A key can never out-permit its owner: validation resolves the owner
//   user so callers apply the owner's permissions, and the level check
//   in assertKeyAllows caps operations by level.
// - Every query is scoped by (workspaceId, userId).
@Injectable()
export class WilennyApiKeyService {
  private readonly logger = new Logger(WilennyApiKeyService.name);

  constructor(
    @InjectRepository(WilennyApiKeyEntity)
    private readonly wilennyApiKeyRepository: Repository<WilennyApiKeyEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}

  async createKey({
    workspaceId,
    userId,
    name,
  }: KeySubject & { name: string }): Promise<CreatedWilennyApiKey> {
    const plainTextKey = generateWilennyApiKeyPlaintext();

    const saved = await this.wilennyApiKeyRepository.save(
      this.wilennyApiKeyRepository.create({
        workspaceId,
        userId,
        name,
        keyPrefix: getWilennyApiKeyVisiblePrefix(plainTextKey),
        keyHash: hashWilennyApiKey(plainTextKey),
        permissionLevel: 1,
        lastUsedAt: null,
        revokedAt: null,
      }),
    );

    return { ...this.toView(saved), plainTextKey };
  }

  async listKeys(subject: KeySubject): Promise<WilennyApiKeyView[]> {
    const keys = await this.wilennyApiKeyRepository.find({
      where: { workspaceId: subject.workspaceId, userId: subject.userId },
      order: { createdAt: 'ASC', id: 'ASC' },
    });

    return keys.map((key) => this.toView(key));
  }

  async getKey(
    subject: KeySubject & { id: string },
  ): Promise<WilennyApiKeyView> {
    const key = await this.findKeyOrThrow(subject);

    return this.toView(key);
  }

  async updateKey({
    workspaceId,
    userId,
    id,
    name,
    permissionLevel,
  }: KeySubject & {
    id: string;
    name?: string;
    permissionLevel?: number;
  }): Promise<WilennyApiKeyView> {
    const key = await this.findKeyOrThrow({ workspaceId, userId, id });

    if (isDefined(permissionLevel)) {
      if (![1, 2, 3].includes(permissionLevel)) {
        throw new WilennyApiKeyException(
          `Invalid permission level ${permissionLevel}`,
          WilennyApiKeyExceptionCode.KEY_LEVEL_INVALID,
        );
      }

      if (permissionLevel > key.permissionLevel) {
        this.logger.warn(
          `Wilenny API key level raised: keyId=${key.id} workspaceId=${workspaceId} userId=${userId} from=${key.permissionLevel} to=${permissionLevel}`,
        );
      } else if (permissionLevel < key.permissionLevel) {
        this.logger.log(
          `Wilenny API key level lowered: keyId=${key.id} workspaceId=${workspaceId} userId=${userId} from=${key.permissionLevel} to=${permissionLevel}`,
        );
      }

      key.permissionLevel = permissionLevel;
    }

    if (isDefined(name)) {
      key.name = name;
    }

    const saved = await this.wilennyApiKeyRepository.save(key);

    return this.toView(saved);
  }

  async revokeKey(
    subject: KeySubject & { id: string },
  ): Promise<WilennyApiKeyView> {
    const key = await this.findKeyOrThrow(subject);

    if (!isDefined(key.revokedAt)) {
      key.revokedAt = new Date();
      this.logger.log(
        `Wilenny API key revoked: keyId=${key.id} workspaceId=${subject.workspaceId} userId=${subject.userId}`,
      );
      await this.wilennyApiKeyRepository.save(key);
    }

    return this.toView(key);
  }

  // Validates a plaintext key. On success it records lastUsedAt and
  // resolves the owner so the caller can apply the owner's permissions:
  // the key never grants more than its owner (Chris's rule).
  async validateKey(
    plainTextKey: string,
  ): Promise<ValidatedWilennyApiKey> {
    if (!isWilennyApiKeyFormatValid(plainTextKey)) {
      throw new WilennyApiKeyException(
        'Malformed Wilenny API key',
        WilennyApiKeyExceptionCode.KEY_INVALID,
      );
    }

    const keyPrefix = getWilennyApiKeyVisiblePrefix(plainTextKey);
    const candidates = await this.wilennyApiKeyRepository.find({
      where: { keyPrefix },
    });
    const keyHash = hashWilennyApiKey(plainTextKey);
    const key = candidates.find((candidate) =>
      hashesEqual(candidate.keyHash, keyHash),
    );

    if (!key) {
      throw new WilennyApiKeyException(
        'Wilenny API key not found',
        WilennyApiKeyExceptionCode.KEY_INVALID,
      );
    }

    if (isDefined(key.revokedAt)) {
      throw new WilennyApiKeyException(
        `Wilenny API key ${key.id} is revoked`,
        WilennyApiKeyExceptionCode.KEY_REVOKED,
      );
    }

    key.lastUsedAt = new Date();
    await this.wilennyApiKeyRepository.save(key);

    const owner = await this.userRepository.findOne({
      where: { id: key.userId },
    });

    if (!owner) {
      throw new WilennyApiKeyException(
        `Owner of Wilenny API key ${key.id} not found`,
        WilennyApiKeyExceptionCode.OWNER_NOT_FOUND,
      );
    }

    return {
      valid: true,
      keyId: key.id,
      name: key.name,
      keyPrefix: key.keyPrefix,
      permissionLevel: key.permissionLevel,
      userId: key.userId,
      userEmail: owner.email,
      workspaceId: key.workspaceId,
      lastUsedAt: key.lastUsedAt.toISOString(),
    };
  }

  // Level gate for future key-authenticated operations:
  // level 1 = read, level 2 = read + write data,
  // level 3 = read + write data + sensitive settings operations.
  assertKeyAllows(
    validated: ValidatedWilennyApiKey,
    requiredLevel: 1 | 2 | 3,
  ): void {
    if (validated.permissionLevel < requiredLevel) {
      throw new WilennyApiKeyException(
        `Wilenny API key ${validated.keyId} level ${validated.permissionLevel} does not allow level ${requiredLevel} operations`,
        WilennyApiKeyExceptionCode.KEY_LEVEL_ESCALATION_FORBIDDEN,
      );
    }
  }

  private async findKeyOrThrow(
    subject: KeySubject & { id: string },
  ): Promise<WilennyApiKeyEntity> {
    const key = await this.wilennyApiKeyRepository.findOne({
      where: {
        id: subject.id,
        workspaceId: subject.workspaceId,
        userId: subject.userId,
      },
    });

    if (!key) {
      throw new WilennyApiKeyException(
        `Wilenny API key ${subject.id} not found`,
        WilennyApiKeyExceptionCode.KEY_NOT_FOUND,
      );
    }

    return key;
  }

  private toView(key: WilennyApiKeyEntity): WilennyApiKeyView {
    return {
      id: key.id,
      name: key.name,
      keyPrefix: key.keyPrefix,
      permissionLevel: key.permissionLevel,
      userId: key.userId,
      workspaceId: key.workspaceId,
      lastUsedAt: key.lastUsedAt?.toISOString() ?? null,
      revokedAt: key.revokedAt?.toISOString() ?? null,
      createdAt: key.createdAt.toISOString(),
      updatedAt: key.updatedAt.toISOString(),
    };
  }
}
