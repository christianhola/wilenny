import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledLogoFrame = styled.div`
  align-items: center;
  aspect-ratio: 1 / 2;
  display: flex;
  flex-shrink: 0;
  height: min(340px, 40vh);
  justify-content: center;
  margin-bottom: ${themeCssVariables.spacing[6]};
  max-width: 92vw;
  width: auto;
`;

const StyledLogo = styled.img`
  animation: onboardingPulsingLogo 0.8s ease-in-out infinite alternate;
  display: block;
  height: 100%;
  max-height: 100%;
  max-width: 100%;
  object-fit: contain;
  object-position: center;
  user-select: none;
  width: 100%;

  @keyframes onboardingPulsingLogo {
    from {
      opacity: 1;
    }
    to {
      opacity: 0.4;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
    opacity: 1;
  }
`;

export const OnboardingPulsingLogo = () => (
  <StyledLogoFrame>
    <StyledLogo src="/images/branding/wilenny-creature.png" alt="Wilenny" />
  </StyledLogoFrame>
);
