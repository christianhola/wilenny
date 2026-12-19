import { useSignInWithTwitter } from '@/auth/sign-in-up/hooks/useSignInWithTwitter';
import {
  SignInUpStep,
  signInUpStepState,
} from '@/auth/states/signInUpStepState';
import { type SocialSsoSignInUpActionType } from '@/auth/types/SocialSsoSignInUpActionType';
import { useLingui } from '@lingui/react/macro';
import { MainButton } from 'twenty-ui/components/input';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { StyledSsoButtonContainer } from './SignInUpSsoButtonStyles';
import { SignInUpSeparator } from './SignInUpSeparator';

export const SignInUpWithTwitter = ({
  action,
  isGlobalScope,
}: {
  action: SocialSsoSignInUpActionType;
  isGlobalScope?: boolean;
}) => {
  const { t } = useLingui();
  const signInUpStep = useAtomStateValue(signInUpStepState);
  const { signInWithTwitter } = useSignInWithTwitter();

  const handleClick = () => {
    signInWithTwitter({ action });
  };

  return (
    <>
      <StyledSsoButtonContainer>
        <MainButton
          onClick={handleClick}
          fullWidth
          variant={signInUpStep === SignInUpStep.Init ? 'solid' : 'outline'}
        >{t`Continue with X`}</MainButton>
      </StyledSsoButtonContainer>
      <SignInUpSeparator />
    </>
  );
};