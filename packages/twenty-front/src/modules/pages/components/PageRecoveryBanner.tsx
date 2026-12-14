import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledBanner = styled.div`
  align-items: center;
  background-color: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  flex-wrap: wrap;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  gap: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
  margin-bottom: ${themeCssVariables.spacing[4]};
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
`;

const StyledBannerButton = styled.button`
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[3]};
  transition: background-color 140ms ease;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }
`;

type PageRecoveryBannerProps = {
  savedAt: number;
  onRecover: () => void;
  onDiscard: () => void;
};

export const PageRecoveryBanner = ({
  savedAt,
  onRecover,
  onDiscard,
}: PageRecoveryBannerProps) => {
  const { t } = useLingui();
  const minutes = Math.floor((Date.now() - savedAt) / 60000);
  const agoLabel =
    minutes <= 1 ? t`1 minute ago` : t`${minutes} minutes ago`;
  return (
    <StyledBanner role="status" aria-live="polite">
      <span>
        {t`We recovered unsaved changes from ${agoLabel}`}
      </span>
      <StyledBannerButton type="button" onClick={onRecover}>
        {t`Recover`}
      </StyledBannerButton>
      <StyledBannerButton type="button" onClick={onDiscard}>
        {t`Discard`}
      </StyledBannerButton>
    </StyledBanner>
  );
};
