import { SettingsApplicationLoadErrorBanner } from '@/settings/applications/components/SettingsApplicationLoadErrorBanner';
import { SettingsWilennyApiKeysCreateDialog, SettingsWilennyApiKeysCreatedDialog } from '@/settings/developers/wilenny-api-keys/components/SettingsWilennyApiKeysCreateDialog';
import { SettingsWilennyApiKeysLevelDialog } from '@/settings/developers/wilenny-api-keys/components/SettingsWilennyApiKeysLevelDialog';
import { SettingsWilennyApiKeysTableRow } from '@/settings/developers/wilenny-api-keys/components/SettingsWilennyApiKeysTableRow';
import { useWilennyApiKeys } from '@/settings/developers/wilenny-api-keys/hooks/useWilennyApiKeys';
import { Table } from '@/ui/layout/table/components/Table';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { IconCopy, IconPlus } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { useCopyToClipboard } from '~/hooks/useCopyToClipboard';

import {
  WILENNY_API_KEY_CREATED_DIALOG_ID,
  WILENNY_API_KEY_CREATE_DIALOG_ID,
} from '@/settings/developers/wilenny-api-keys/components/SettingsWilennyApiKeysCreateDialog';
import { WILENNY_API_KEY_LEVELS } from '@/settings/developers/wilenny-api-keys/utils/wilennyApiKeyLevel';
import { type CreatedWilennyApiKey } from '@/settings/developers/wilenny-api-keys/utils/wilennyApiKeysApi';

const StyledActions = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
`;

// Table needs horizontal scroll on narrow viewports so no column is cut.
const StyledTableScroll = styled.div`
  overflow-x: auto;
  width: 100%;
`;

const StyledEmptyState = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[4]} ${themeCssVariables.spacing[2]};
`;

const StyledLoading = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  padding: ${themeCssVariables.spacing[4]} ${themeCssVariables.spacing[2]};
`;

const getRevokeDialogId = (keyId: string): string =>
  `wilenny-api-key-revoke-dialog-${keyId}`;

type SettingsWilennyApiKeysSectionProps = {
  canManage: boolean;
};

// Wilenny API keys (pieza 11c). Rendered only for administrators: the
// caller checks the API_KEYS_AND_WEBHOOKS flag, and the backend checks
// it again on every call. Nothing here shows fake data.
export const SettingsWilennyApiKeysSection = ({
  canManage,
}: SettingsWilennyApiKeysSectionProps) => {
  const { t } = useLingui();
  const { openDialog, closeDialog } = useDialog();
  const { enqueueToast } = useToast();
  const { copyToClipboard } = useCopyToClipboard();

  const { keys, status, errorMessage, reload, createKey, changeLevel, revokeKey } =
    useWilennyApiKeys();

  const [createdKey, setCreatedKey] = useState<CreatedWilennyApiKey | null>(null);
  const [levelKeyId, setLevelKeyId] = useState<string | null>(null);

  if (!canManage) {
    return null;
  }

  const levelKey =
    keys.find((key) => key.id === levelKeyId) ?? null;

  const handleCreated = (created: CreatedWilennyApiKey) => {
    setCreatedKey(created);
    openDialog(WILENNY_API_KEY_CREATED_DIALOG_ID);
  };

  const handleCloseCreated = () => {
    setCreatedKey(null);
  };

  const handleCopyCreated = () => {
    if (createdKey === null) {
      return;
    }
    copyToClipboard(createdKey.plainTextKey, t`API key copied to clipboard`);
  };

  const handleLevelClick = (keyId: string) => {
    setLevelKeyId(keyId);
    openDialog(`wilenny-api-key-level-dialog-${keyId}`);
  };

  const handleRevokeConfirm = async (keyId: string) => {
    try {
      await revokeKey(keyId);
      enqueueToast({
        status: 'success',
        children: t`API key revoked. It no longer works.`,
      });
    } catch (error) {
      enqueueToast({
        status: 'error',
        children:
          error instanceof Error
            ? error.message
            : t`The API key could not be revoked.`,
      });
    } finally {
      closeDialog(getRevokeDialogId(keyId));
    }
  };

  const gridAutoColumns =
    'minmax(110px, 2fr) minmax(80px, 1fr) 70px 130px 130px 90px minmax(170px, auto)';

  return (
    <>
      <StyledActions>
        <Button
          variant="outline"
          size="sm"
          startIcon={<IconPlus />}
          data-testid="wilenny-api-keys-create-button"
          onClick={() => openDialog(WILENNY_API_KEY_CREATE_DIALOG_ID)}
        >
          {t`Create API key`}
        </Button>
      </StyledActions>

      {status === 'error' ? (
        <SettingsApplicationLoadErrorBanner
          message={
            errorMessage ??
            t`Your API keys could not be loaded. Check your connection and try again.`
          }
          onRetry={() => {
            void reload();
          }}
        />
      ) : status === 'loading' ? (
        <StyledLoading>{t`Loading API keys…`}</StyledLoading>
      ) : keys.length === 0 ? (
        <StyledEmptyState>
          <div>
            {t`No API keys yet. An API key is a secret that a program or integration uses to access this workspace data on your behalf.`}
          </div>
          <div>
            {t`Create one, copy it once, and give it to the program that needs it. A key starts read-only (Level 1) and never has more power than you.`}
          </div>
        </StyledEmptyState>
      ) : (
        <StyledTableScroll>
        <Table>
          <TableRow gridAutoColumns={gridAutoColumns}>
            <TableHeader>{t`Name`}</TableHeader>
            <TableHeader>{t`Prefix`}</TableHeader>
            <TableHeader>{t`Level`}</TableHeader>
            <TableHeader>{t`Created`}</TableHeader>
            <TableHeader>{t`Last used`}</TableHeader>
            <TableHeader>{t`Status`}</TableHeader>
            <TableHeader></TableHeader>
          </TableRow>
          <TableBody>
            {keys.map((apiKey) => {
              const isRevoked = isDefined(apiKey.revokedAt);
              const hasLevels = WILENNY_API_KEY_LEVELS.length > 1;

              return (
                <SettingsWilennyApiKeysTableRow
                  key={apiKey.id}
                  apiKey={apiKey}
                  actions={
                    isRevoked ? (
                      <span>-</span>
                    ) : (
                      <StyledActions>
                        <Button
                          variant="outline"
                          size="sm"
                          data-testid={`wilenny-api-key-level-button-${apiKey.id}`}
                          onClick={() => handleLevelClick(apiKey.id)}
                        >
                          {t`Change level`}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          color="danger"
                          data-testid={`wilenny-api-key-revoke-button-${apiKey.id}`}
                          disabled={!hasLevels}
                          onClick={() =>
                            openDialog(getRevokeDialogId(apiKey.id))
                          }
                        >
                          {t`Revoke`}
                        </Button>
                        <ConfirmationDialog
                          dialogId={getRevokeDialogId(apiKey.id)}
                          title={t`Revoke API key`}
                          subtitle={
                            <>
                              <div>
                                {t`“${apiKey.name}” (${apiKey.keyPrefix}…) will stop working right away. Programs using it will lose access.`}
                              </div>
                              <div>{t`This cannot be undone. You can create a new key at any time.`}</div>
                            </>
                          }
                          confirmButtonText={t`Revoke key`}
                          onConfirmClick={() => handleRevokeConfirm(apiKey.id)}
                          shouldWaitForConfirmBeforeClosing
                        />
                      </StyledActions>
                    )
                  }
                />
              );
            })}
          </TableBody>
        </Table>
        </StyledTableScroll>
      )}

      <SettingsWilennyApiKeysCreateDialog
        onCreate={createKey}
        onCreated={handleCreated}
      />
      <SettingsWilennyApiKeysLevelDialog
        apiKey={levelKey}
        onChangeLevel={changeLevel}
      />
      <SettingsWilennyApiKeysCreatedDialog
        createdKey={createdKey}
        onClose={handleCloseCreated}
        copyButton={
          <Button
            variant="outline"
            startIcon={<IconCopy />}
            onClick={handleCopyCreated}
          >
            {t`Copy`}
          </Button>
        }
      />
    </>
  );
};
