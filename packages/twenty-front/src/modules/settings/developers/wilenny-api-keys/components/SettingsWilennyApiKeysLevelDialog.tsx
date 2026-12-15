import { DialogInstance } from '@/ui/layout/dialog/components/DialogInstance';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useEffect, useState } from 'react';
import { Button } from 'twenty-ui/primitives/input';
import { Dialog } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

import {
  getWilennyApiKeyLevelDescription,
  getWilennyApiKeyLevelLabel,
  WILENNY_API_KEY_LEVELS,
  type WilennyApiKeyLevel,
} from '@/settings/developers/wilenny-api-keys/utils/wilennyApiKeyLevel';
import { type WilennyApiKey } from '@/settings/developers/wilenny-api-keys/utils/wilennyApiKeysApi';

const StyledBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledLevelOption = styled.button<{ $isSelected: boolean }>`
  align-items: flex-start;
  background-color: ${({ $isSelected }) =>
    $isSelected
      ? themeCssVariables.accent.quaternary
      : themeCssVariables.background.secondary};
  border: 1px solid
    ${({ $isSelected }) =>
      $isSelected
        ? themeCssVariables.accent.tertiary
        : themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[3]} ${themeCssVariables.spacing[4]};
  text-align: left;
  width: 100%;
`;

const StyledLevelDescription = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.regular};
`;

const StyledError = styled.div`
  color: ${themeCssVariables.font.color.danger};
  font-size: ${themeCssVariables.font.size.sm};
`;

export const getWilennyApiKeyLevelDialogId = (keyId: string): string =>
  `wilenny-api-key-level-dialog-${keyId}`;

type SettingsWilennyApiKeysLevelDialogProps = {
  apiKey: WilennyApiKey | null;
  onChangeLevel: (id: string, level: number) => Promise<WilennyApiKey>;
};

export const SettingsWilennyApiKeysLevelDialog = ({
  apiKey,
  onChangeLevel,
}: SettingsWilennyApiKeysLevelDialogProps) => {
  const { t } = useLingui();
  const { closeDialog } = useDialog();
  const [selectedLevel, setSelectedLevel] = useState<WilennyApiKeyLevel>(1);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (apiKey !== null) {
      setSelectedLevel(
        (WILENNY_API_KEY_LEVELS.includes(apiKey.permissionLevel as WilennyApiKeyLevel)
          ? apiKey.permissionLevel
          : 1) as WilennyApiKeyLevel,
      );
      setErrorMessage(null);
    }
  }, [apiKey]);

  if (apiKey === null) {
    return null;
  }

  const dialogId = getWilennyApiKeyLevelDialogId(apiKey.id);
  const isUnchanged = selectedLevel === apiKey.permissionLevel;
  const isRaising = selectedLevel > apiKey.permissionLevel;

  const handleClose = () => {
    closeDialog(dialogId);
    setErrorMessage(null);
  };

  const handleConfirm = async () => {
    if (isUnchanged || isSaving) {
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);

    try {
      await onChangeLevel(apiKey.id, selectedLevel);
      handleClose();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : t`The API key level could not be updated.`,
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DialogInstance dialogId={dialogId} dismissible renderInDocumentBody>
      {({ onKeyDown }) => (
        <Dialog.Popup
          onKeyDown={onKeyDown}
          size="sm"
          aria-label={t`Change API key level`}
        >
          <Dialog.Header>
            <Dialog.Title>{t`Change API key level`}</Dialog.Title>
            <Dialog.Description>
              {t`Choose what “${apiKey.name}” (${apiKey.keyPrefix}…) can do. A key can never do more than its owner.`}
            </Dialog.Description>
          </Dialog.Header>
          <Dialog.Body>
            <StyledBody>
              {WILENNY_API_KEY_LEVELS.map((level) => (
                <StyledLevelOption
                  key={level}
                  type="button"
                  $isSelected={selectedLevel === level}
                  aria-pressed={selectedLevel === level}
                  data-testid={`wilenny-api-key-level-${level}`}
                  onClick={() => setSelectedLevel(level)}
                >
                  <span>{t(getWilennyApiKeyLevelLabel(level))}</span>
                  <StyledLevelDescription>
                    {t(getWilennyApiKeyLevelDescription(level))}
                  </StyledLevelDescription>
                </StyledLevelOption>
              ))}
              {isRaising && (
                <StyledError role="alert">
                  {t`Raising the level gives this key more power. The change is recorded.`}
                </StyledError>
              )}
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
              disabled={isSaving}
            >
              {t`Cancel`}
            </Button>
            <Button
              variant="solid"
              color={isRaising ? 'danger' : 'accent'}
              onClick={() => {
                void handleConfirm();
              }}
              loading={isSaving}
              disabled={isUnchanged}
            >
              {isRaising ? t`Raise level` : t`Save level`}
            </Button>
          </Dialog.Footer>
        </Dialog.Popup>
      )}
    </DialogInstance>
  );
};
