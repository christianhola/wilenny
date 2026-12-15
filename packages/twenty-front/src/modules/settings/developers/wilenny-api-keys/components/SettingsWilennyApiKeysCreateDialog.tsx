import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { DialogInstance } from '@/ui/layout/dialog/components/DialogInstance';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isNonEmptyString } from 'twenty-shared/utils';
import { Button } from 'twenty-ui/primitives/input';
import { Dialog } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

import { type CreatedWilennyApiKey } from '@/settings/developers/wilenny-api-keys/utils/wilennyApiKeysApi';

export const WILENNY_API_KEY_CREATE_DIALOG_ID = 'wilenny-api-keys-create-dialog';
export const WILENNY_API_KEY_CREATED_DIALOG_ID =
  'wilenny-api-keys-created-dialog';

const StyledBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

const StyledLabel = styled.label`
  color: ${themeCssVariables.font.color.secondary};
  display: block;
  font-size: ${themeCssVariables.font.size.sm};
  margin-bottom: ${themeCssVariables.spacing[1]};
`;

const StyledError = styled.div`
  color: ${themeCssVariables.font.color.danger};
  font-size: ${themeCssVariables.font.size.sm};
`;

const StyledKeyBox = styled.div`
  background-color: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
  padding: ${themeCssVariables.spacing[3]} ${themeCssVariables.spacing[4]};
`;

type SettingsWilennyApiKeysCreateDialogProps = {
  onCreate: (name: string) => Promise<CreatedWilennyApiKey>;
  onCreated: (created: CreatedWilennyApiKey) => void;
};

export const SettingsWilennyApiKeysCreateDialog = ({
  onCreate,
  onCreated,
}: SettingsWilennyApiKeysCreateDialogProps) => {
  const { t } = useLingui();
  const { closeDialog } = useDialog();
  const [name, setName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleClose = () => {
    closeDialog(WILENNY_API_KEY_CREATE_DIALOG_ID);
    setName('');
    setErrorMessage(null);
  };

  const handleCreate = async () => {
    const trimmedName = name.trim();
    if (!isNonEmptyString(trimmedName) || isCreating) {
      return;
    }

    setIsCreating(true);
    setErrorMessage(null);

    try {
      const created = await onCreate(trimmedName);
      handleClose();
      onCreated(created);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : t`The API key could not be created.`,
      );
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <DialogInstance
      dialogId={WILENNY_API_KEY_CREATE_DIALOG_ID}
      dismissible
      renderInDocumentBody
    >
      {({ onKeyDown }) => (
        <Dialog.Popup
          onKeyDown={onKeyDown}
          size="sm"
          aria-label={t`Create API key`}
        >
          <Dialog.Header>
            <Dialog.Title>{t`Create API key`}</Dialog.Title>
            <Dialog.Description>
              {t`Give the key a name so you can recognise it later. It starts at Level 1 (read only).`}
            </Dialog.Description>
          </Dialog.Header>
          <Dialog.Body>
            <StyledBody>
              <div>
                <StyledLabel htmlFor="wilenny-api-key-name">
                  {t`Name`}
                </StyledLabel>
                <SettingsTextInput
                  instanceId="wilenny-api-key-name-input"
                  dataTestId="wilenny-api-key-name-input"
                  value={name}
                  placeholder={t`For example: Accounting integration`}
                  onChange={(value) => setName(value)}
                  onInputEnter={() => {
                    void handleCreate();
                  }}
                  autoFocusOnMount
                  fullWidth
                />
              </div>
              {errorMessage !== null && (
                <StyledError role="alert">{errorMessage}</StyledError>
              )}
            </StyledBody>
          </Dialog.Body>
          <Dialog.Footer>
            <Button
              variant="outline"
              color="secondary"
              onClick={handleClose}
              disabled={isCreating}
            >
              {t`Cancel`}
            </Button>
            <Button
              variant="solid"
              color="accent"
              onClick={() => {
                void handleCreate();
              }}
              loading={isCreating}
              disabled={!isNonEmptyString(name.trim())}
            >
              {t`Create key`}
            </Button>
          </Dialog.Footer>
        </Dialog.Popup>
      )}
    </DialogInstance>
  );
};

type SettingsWilennyApiKeysCreatedDialogProps = {
  createdKey: CreatedWilennyApiKey | null;
  onClose: () => void;
  copyButton: React.ReactNode;
};

export const SettingsWilennyApiKeysCreatedDialog = ({
  createdKey,
  onClose,
  copyButton,
}: SettingsWilennyApiKeysCreatedDialogProps) => {
  const { t } = useLingui();
  const { closeDialog } = useDialog();

  const handleClose = () => {
    closeDialog(WILENNY_API_KEY_CREATED_DIALOG_ID);
    onClose();
  };

  return (
    <DialogInstance
      dialogId={WILENNY_API_KEY_CREATED_DIALOG_ID}
      dismissible
      renderInDocumentBody
      onClose={onClose}
    >
      {({ onKeyDown }) => (
        <Dialog.Popup
          onKeyDown={onKeyDown}
          size="sm"
          aria-label={t`Your API key is ready`}
        >
          <Dialog.Header>
            <Dialog.Title>{t`Your API key is ready`}</Dialog.Title>
            <Dialog.Description>
              {t`Copy it now and save it somewhere safe. You will not see it again.`}
            </Dialog.Description>
          </Dialog.Header>
          <Dialog.Body>
            <StyledBody>
              {createdKey !== null && (
                <StyledKeyBox data-testid="wilenny-api-key-plaintext">
                  {createdKey.plainTextKey}
                </StyledKeyBox>
              )}
              <StyledKeyBox>
                {t`For security, Wilenny only keeps a fingerprint of this key. If you lose it, revoke it and create a new one.`}
              </StyledKeyBox>
            </StyledBody>
          </Dialog.Body>
          <Dialog.Footer>
            {copyButton}
            <Button variant="solid" color="accent" onClick={handleClose}>
              {t`Done`}
            </Button>
          </Dialog.Footer>
        </Dialog.Popup>
      )}
    </DialogInstance>
  );
};
