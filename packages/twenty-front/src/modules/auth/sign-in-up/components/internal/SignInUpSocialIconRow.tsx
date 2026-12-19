import { styled } from '@linaria/react';
import { useAuth } from '@/auth/hooks/useAuth';
import { authProvidersState } from '@/client-config/states/authProvidersState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledRowContainer = styled.div`
  align-items: center;
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
  margin-top: ${themeCssVariables.spacing[6]};
  width: 100%;
`;

const StyledDivider = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  font-size: ${themeCssVariables.font.size.xs};
  gap: ${themeCssVariables.spacing[3]};
  letter-spacing: 0.08em;
  text-transform: uppercase;
  width: 100%;

  &::before,
  &::after {
    background: ${themeCssVariables.border.color.medium};
    content: '';
    flex: 1;
    height: 1px;
  }
`;

const StyledIconsRow = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[3]};
  justify-content: center;
`;

const StyledIconButton = styled.button`
  align-items: center;
  background: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.md};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: flex;
  height: 52px;
  justify-content: center;
  padding: 0;
  touch-action: manipulation;
  transition:
    border-color 160ms ease,
    transform 160ms cubic-bezier(0.23, 1, 0.32, 1),
    background 160ms ease;
  width: 52px;

  &:hover {
    border-color: ${themeCssVariables.font.color.secondary};
  }

  &:active {
    transform: scale(0.93);
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.font.color.primary};
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;

    &:active {
      transform: none;
    }
  }
`;

const StyledSvg = styled.svg`
  display: block;
  height: 22px;
  width: 22px;
`;

const GoogleIcon = () => (
  <StyledSvg viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.8-2.4 3.9l3.7 2.9c2.2-2 3.7-5 3.7-8.9z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5.1L1.3 17.2C3.3 21.2 7.3 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3L1.3 6.8C.5 8.4 0 10.1 0 12s.5 3.6 1.3 5.2l3.9-2.9z"
    />
    <path
      fill="#EA4335"
      d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.8 1.3 6.8l3.9 2.9c.9-2.9 3.6-5 6.8-5z"
    />
  </StyledSvg>
);

const GithubIcon = () => (
  <StyledSvg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </StyledSvg>
);

const XIcon = () => (
  <StyledSvg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M14.234 10.162L22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z" />
  </StyledSvg>
);

const NotionIcon = () => (
  <StyledSvg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.295c-.466.046-.56.28-.374.466zm.793 3.08v13.904c0 .747.373 1.027 1.214.98l14.523-.84c.841-.046.935-.56.935-1.167V6.354c0-.606-.233-.933-.748-.887l-15.177.887c-.56.047-.747.327-.747.933zm14.337.745c.093.42 0 .84-.42.888l-.7.14v10.264c-.608.327-1.168.514-1.635.514-.748 0-.935-.234-1.495-.933l-4.577-7.186v6.952L12.21 19s0 .84-1.168.84l-3.222.186c-.093-.186 0-.653.327-.746l.84-.233V9.854L7.822 9.76c-.094-.42.14-1.026.793-1.073l3.456-.233 4.764 7.279v-6.44l-1.215-.139c-.093-.514.28-.887.747-.933zM1.936 1.035l13.31-.98c1.634-.14 2.055-.047 3.082.7l4.249 2.986c.7.513.934.653.934 1.213v16.378c0 1.026-.373 1.634-1.68 1.726l-15.458.934c-.98.047-1.448-.093-1.962-.747l-3.129-4.06c-.56-.747-.793-1.306-.793-1.96V2.667c0-.839.374-1.54 1.447-1.632" />
  </StyledSvg>
);

const PROVIDERS = [
  { name: 'Google', Icon: GoogleIcon },
  { name: 'GitHub', Icon: GithubIcon },
  { name: 'X', Icon: XIcon },
  { name: 'Notion', Icon: NotionIcon },
];

export const SignInUpSocialIconRow = () => {
  const authProviders = useAtomStateValue(authProvidersState);
  const { signInWithGoogle, signInWithGithub, signInWithTwitter, signInWithNotion } =
    useAuth();

  const availableProviders = PROVIDERS.filter(({ name }) => {
    const ap = authProviders as any;
    if (name === 'Google') return ap?.google ?? true;
    if (name === 'GitHub') return ap?.github ?? false;
    if (name === 'X') return ap?.twitter ?? false;
    if (name === 'Notion') return ap?.notion ?? false;
    return true;
  });

  const handleClick = (name: string) => {
    switch (name) {
      case 'Google':
        signInWithGoogle({ action: 'list-available-workspaces' });
        break;
      case 'GitHub':
        signInWithGithub({ action: 'list-available-workspaces' });
        break;
      case 'X':
        signInWithTwitter({ action: 'list-available-workspaces' });
        break;
      case 'Notion':
        signInWithNotion({ action: 'list-available-workspaces' });
        break;
      default:
        break;
    }
  };

  return (
  <StyledRowContainer>
    <StyledDivider>Or continue with</StyledDivider>
    <StyledIconsRow>
      {availableProviders.map(({ name, Icon }) => (
        <StyledIconButton
          key={name}
          type="button"
          title={name}
          aria-label={name}
          onClick={() => handleClick(name)}
        >
          <Icon />
        </StyledIconButton>
      ))}
    </StyledIconsRow>
  </StyledRowContainer>
  );
};
