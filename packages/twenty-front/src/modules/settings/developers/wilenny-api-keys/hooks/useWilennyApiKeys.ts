import { useCallback, useEffect, useRef, useState } from 'react';

import {
  createWilennyApiKey,
  listWilennyApiKeys,
  revokeWilennyApiKey,
  updateWilennyApiKeyLevel,
  type CreatedWilennyApiKey,
  type WilennyApiKey,
} from '@/settings/developers/wilenny-api-keys/utils/wilennyApiKeysApi';

export type WilennyApiKeysStatus = 'loading' | 'ready' | 'error';

type UseWilennyApiKeysResult = {
  keys: WilennyApiKey[];
  status: WilennyApiKeysStatus;
  errorMessage: string | null;
  reload: () => Promise<void>;
  createKey: (name: string) => Promise<CreatedWilennyApiKey>;
  changeLevel: (id: string, permissionLevel: number) => Promise<WilennyApiKey>;
  revokeKey: (id: string) => Promise<WilennyApiKey>;
};

// Real state over the REST backend (pieza 11b): no fake data. On any
// failure the status is `error` with the server message, and the list
// is left empty rather than showing stale rows as if they were current.
export const useWilennyApiKeys = (): UseWilennyApiKeysResult => {
  const [keys, setKeys] = useState<WilennyApiKey[]>([]);
  const [status, setStatus] = useState<WilennyApiKeysStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const reload = useCallback(async () => {
    setErrorMessage(null);
    try {
      const loadedKeys = await listWilennyApiKeys();
      if (!isMountedRef.current) {
        return;
      }
      setKeys(loadedKeys);
      setStatus('ready');
    } catch (error) {
      if (!isMountedRef.current) {
        return;
      }
      setKeys([]);
      setErrorMessage(
        error instanceof Error ? error.message : 'Your API keys could not be loaded.',
      );
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const createKey = useCallback(
    async (name: string): Promise<CreatedWilennyApiKey> => {
      const created = await createWilennyApiKey(name);
      // The new row appears without a full reload; the plaintext is kept
      // only by the caller (the one-time dialog), never in this state.
      setKeys((current) => [
        ...current,
        {
          id: created.id,
          name: created.name,
          keyPrefix: created.keyPrefix,
          permissionLevel: created.permissionLevel,
          userId: created.userId,
          workspaceId: created.workspaceId,
          lastUsedAt: created.lastUsedAt,
          revokedAt: created.revokedAt,
          createdAt: created.createdAt,
          updatedAt: created.updatedAt,
        },
      ]);
      setStatus('ready');
      setErrorMessage(null);
      return created;
    },
    [],
  );

  const applyUpdatedKey = useCallback((updated: WilennyApiKey) => {
    setKeys((current) =>
      current.map((key) => (key.id === updated.id ? updated : key)),
    );
  }, []);

  const changeLevel = useCallback(
    async (id: string, permissionLevel: number): Promise<WilennyApiKey> => {
      const updated = await updateWilennyApiKeyLevel(id, permissionLevel);
      applyUpdatedKey(updated);
      return updated;
    },
    [applyUpdatedKey],
  );

  const revokeKey = useCallback(
    async (id: string): Promise<WilennyApiKey> => {
      const updated = await revokeWilennyApiKey(id);
      applyUpdatedKey(updated);
      return updated;
    },
    [applyUpdatedKey],
  );

  return { keys, status, errorMessage, reload, createKey, changeLevel, revokeKey };
};
