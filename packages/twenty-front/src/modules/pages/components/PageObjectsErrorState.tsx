import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { IconAlertTriangle, IconRefresh } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  align-items: center;
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.secondary};
  display: flex;
  flex-direction: column;
  font-family: ${themeCssVariables.font.family};
  gap: ${themeCssVariables.spacing[3]};
  margin: 0 auto;
  max-width: 560px;
  padding: ${themeCssVariables.spacing[8]} ${themeCssVariables.spacing[4]};
  text-align: center;
  width: 100%;
`;

const StyledIcon = styled.div`
  color: ${themeCssVariables.font.color.danger};
  display: flex;
`;

const StyledTitle = styled.h2`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.lg};
  font-weight: ${themeCssVariables.font.weight.semiBold};
  margin: 0;
`;

const StyledText = styled.p`
  line-height: 1.5;
  margin: 0;
`;

const StyledObjectList = styled.code`
  background: ${themeCssVariables.background.tertiary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  font-family: monospace;
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
`;

const StyledRetryButton = styled.button`
  align-items: center;
  background: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: inline-flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[3]};

  &:hover {
    background: ${themeCssVariables.background.transparent.light};
  }
`;

type PageObjectsErrorStateProps = {
  missingObjects: string[];
  onRetry?: () => void;
};

export const PageObjectsErrorState = ({
  missingObjects,
  onRetry,
}: PageObjectsErrorStateProps) => {
  const { t } = useLingui();
  const theme = useTheme();

  const handleRetry = () => {
    if (onRetry) {
      onRetry();
      return;
    }
    window.location.reload();
  };

  return (
    <StyledContainer role="alert" data-testid="page-objects-error">
      <StyledIcon>
        <IconAlertTriangle size={theme.icon.size.lg} />
      </StyledIcon>
      <StyledTitle>{t`Pages are not available yet`}</StyledTitle>
      <StyledText>
        {t`The backend connected to this app does not have these page objects:`}
      </StyledText>
      <StyledObjectList>{missingObjects.join(', ')}</StyledObjectList>
      <StyledText>
        {t`Run the pending backend migrations, or point the app to a backend that has them. The rest of the app is still usable.`}
      </StyledText>
      <StyledRetryButton type="button" onClick={handleRetry}>
        <IconRefresh size={theme.icon.size.sm} />
        {t`Reload`}
      </StyledRetryButton>
    </StyledContainer>
  );
};
