import { useHasMultipleAuthMethods } from '@/auth/sign-in-up/hooks/useHasMultipleAuthMethods';
import { useSignInWithGithub } from '@/auth/sign-in-up/hooks/useSignInWithGithub';
import {
  SignInUpStep,
  signInUpStepState,
} from '@/auth/states/signInUpStepState';
import { type SocialSsoSignInUpActionType } from '@/auth/types/SocialSsoSignInUpActionType';
import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';
import { MainButton } from 'twenty-ui/components/input';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { StyledSsoButtonContainer } from './SignInUpSsoButtonStyles';
import { SignInUpSeparator } from './SignInUpSeparator';

export const SignInUpWithGithub = ({
  action,
  isGlobalScope,
}: {
  action: SocialSsoSignInUpActionType;
  isGlobalScope?: boolean;
}) => {
  const { t } = useLingui();
  const signInUpStep = useAtomStateValue(signInUpStepState);
  const { signInWithGithub } = useSignInWithGithub();

  const handleClick = () => {
    signInWithGithub({ action });
  };

  return (
    <>
      <StyledSsoButtonContainer>
        <MainButton
          onClick={handleClick}
          fullWidth
          variant={signInUpStep === SignInUpStep.Init ? 'solid' : 'outline'}
        >{t`Continue with GitHub`}</MainButton>
      </StyledSsoButtonContainer>
      <SignInUpSeparator />
    </>
  );
};