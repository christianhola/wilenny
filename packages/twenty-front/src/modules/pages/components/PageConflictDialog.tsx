import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledVersions = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[3]};
  max-height: 46vh;
  overflow-y: auto;
  text-align: left;
`;

const StyledVersionBlock = styled.div`
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
`;

const StyledVersionTitle = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  margin-bottom: ${themeCssVariables.spacing[1]};
`;

const StyledVersionText = styled.pre`
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  margin: 0;
  max-height: 22vh;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: break-word;
`;

type PageConflictDialogProps = {
  myVersionText: string;
  serverVersionText: string;
  onKeepMine: () => void | Promise<void>;
  onLoadServer: () => void | Promise<void>;
  onClose: () => void;
};

export const PageConflictDialog = ({
  myVersionText,
  serverVersionText,
  onKeepMine,
  onLoadServer,
  onClose,
}: PageConflictDialogProps) => {
  const { t } = useLingui();
  return (
    <ConfirmationDialog
      dialogId="page-save-conflict"
      title={t`This page changed elsewhere`}
      subtitle={
        <StyledVersions>
          <span>{t`This page changed in another tab or on another device.`}</span>
          <StyledVersionBlock>
            <StyledVersionTitle>{t`Your version`}</StyledVersionTitle>
            <StyledVersionText>{myVersionText || '—'}</StyledVersionText>
          </StyledVersionBlock>
          <StyledVersionBlock>
            <StyledVersionTitle>{t`Server version`}</StyledVersionTitle>
            <StyledVersionText>{serverVersionText || '—'}</StyledVersionText>
          </StyledVersionBlock>
        </StyledVersions>
      }
      confirmButtonText={t`Keep my version`}
      hideCancelButton={false}
      onConfirmClick={onKeepMine}
      onClose={onClose}
      AdditionalButtons={
        <button
          type="button"
          onClick={() => void onLoadServer()}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'inherit',
            cursor: 'pointer',
            font: 'inherit',
            padding: '0 12px',
          }}
        >
          {t`Load server version`}
        </button>
      }
    />
  );
};
