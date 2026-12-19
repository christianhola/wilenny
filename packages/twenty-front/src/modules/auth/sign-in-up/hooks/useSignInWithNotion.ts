import { useParams, useSearchParams } from 'react-router-dom';

import { useAuth } from '@/auth/hooks/useAuth';
import { type SocialSsoSignInUpActionType } from '@/auth/types/SocialSsoSignInUpActionType';
import { BILLING_CHECKOUT_SESSION_DEFAULT_VALUE } from '@/settings/billing/constants/BillingCheckoutSessionDefaultValue';

export const useSignInWithNotion = () => {
  const workspaceInviteHash = useParams().workspaceInviteHash;
  const [searchParams] = useSearchParams();
  const workspacePersonalInviteToken =
    searchParams.get('inviteToken') ?? undefined;

  const { signInWithNotion } = useAuth();

  return {
    signInWithNotion: ({ action }: { action: SocialSsoSignInUpActionType }) =>
      signInWithNotion({
        workspaceInviteHash,
        workspacePersonalInviteToken,
        billingCheckoutSession: BILLING_CHECKOUT_SESSION_DEFAULT_VALUE,
        action,
      }),
  };
};