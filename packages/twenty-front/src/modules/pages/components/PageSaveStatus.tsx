import { type PageSaveState } from '@/pages/utils/pageSaveState';
import { formatSavedAgo } from '@/pages/utils/pageSaveState';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { msg } from '@lingui/core/macro';
import { useEffect, useState } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledSaveArea = styled.span`
  align-items: center;
  display: inline-flex;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[2]};
  margin-left: auto;
  padding-left: ${themeCssVariables.spacing[3]};
`;

const StyledSaveLabel = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: 12px;
  line-height: 20px;
  white-space: nowrap;
`;

const StyledErrorLabel = styled.span`
  color: ${themeCssVariables.font.color.danger};
  font-size: 12px;
  line-height: 20px;
  white-space: nowrap;
`;

const StyledRetryButton = styled.button`
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.danger};
  cursor: pointer;
  font: inherit;
  font-size: 12px;
  line-height: 20px;
  padding: 0 ${themeCssVariables.spacing[1]};
  text-decoration: underline;
  text-underline-offset: 2px;

  &:hover {
    color: ${themeCssVariables.font.color.primary};
  }
`;

/* Punto lima de 6 px junto al título: cambios sin guardar y sin
   petición en vuelo. */
export const StyledDirtyDot = styled.span`
  background-color: var(--t-color-lime9);
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
  height: 6px;
  margin-top: 10px;
  width: 6px;
`;

type PageSaveStatusProps = {
  saveState: PageSaveState;
  onRetry: () => void;
};

export const PageSaveStatus = ({ saveState, onRetry }: PageSaveStatusProps) => {
  const { t } = useLingui();
  const [nowTick, setNowTick] = useState(0);

  // Refresca "Guardado hace X" cada 30 s en reposo prolongado.
  useEffect(() => {
    if (saveState.status !== 'saved' || saveState.lastSavedAt === null) return;
    const interval = window.setInterval(() => setNowTick((v) => v + 1), 30000);
    return () => window.clearInterval(interval);
  }, [saveState.status, saveState.lastSavedAt]);
  void nowTick;

  if (saveState.status === 'idle') return null;

  if (saveState.status === 'saving') {
    return (
      <StyledSaveArea aria-live="polite">
        <StyledSaveLabel>{t(msg({ id: 'database.saving', message: 'Saving…' }))}</StyledSaveLabel>
      </StyledSaveArea>
    );
  }

  if (saveState.status === 'error') {
    return (
      <StyledSaveArea aria-live="polite">
        <StyledErrorLabel>{t(msg({ id: 'database.saveFailed', message: "Couldn’t save" }))}</StyledErrorLabel>
        <StyledRetryButton type="button" onClick={onRetry}>
          {t`Retry`}
        </StyledRetryButton>
      </StyledSaveArea>
    );
  }

  if (saveState.status === 'conflict') {
    return (
      <StyledSaveArea aria-live="polite">
        <StyledErrorLabel>{t`Changed elsewhere`}</StyledErrorLabel>
      </StyledSaveArea>
    );
  }

  if (saveState.status === 'saved' && saveState.lastSavedAt !== null) {
    const ago = formatSavedAgo(saveState.lastSavedAt, {
      justNow: t`Saved`,
      minutesAgo: (count) =>
        count === 1 ? t`Saved 1 min ago` : t`Saved ${count} min ago`,
      hoursAgo: (count) =>
        count === 1 ? t`Saved 1 h ago` : t`Saved ${count} h ago`,
    });
    const justSaved = ago === t`Saved`;
    return (
      <StyledSaveArea aria-live="polite">
        {justSaved ? (
          <StyledSaveLabel>{t`Saved`}</StyledSaveLabel>
        ) : (
          <StyledSaveLabel>{ago}</StyledSaveLabel>
        )}
      </StyledSaveArea>
    );
  }

  return null;
};
