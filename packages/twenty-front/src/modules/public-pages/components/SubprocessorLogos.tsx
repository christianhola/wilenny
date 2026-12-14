import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

export type SubprocessorLogo = {
  name: string;
  role: string;
  // Devicons logo file under /images/providers/. When a provider has no
  // Devicons icon, fall back to the Simple Icons path in `path`.
  slug?: string;
  color?: string;
  path?: string;
};

// Providers that process workspace data on Wilenny's behalf. Keep this list
// in sync with the "Sharing and subprocessors" section of the Privacy Policy.
export const SUBPROCESSORS: SubprocessorLogo[] = [
  {
    name: 'Supabase',
    role: 'Managed database',
    slug: 'supabase',
  },
  {
    name: 'Railway',
    role: 'Application hosting',
    slug: 'railway',
  },
  {
    name: 'Vercel',
    role: 'Frontend hosting',
    slug: 'vercel',
  },
  {
    name: 'Cloudflare',
    role: 'CDN, DNS and security',
    slug: 'cloudflare',
  },
  {
    name: 'Stripe',
    role: 'Payment processing',
    slug: 'stripe',
  },
  {
    name: 'Resend',
    role: 'Transactional email',
    color: 'currentColor',
    path: 'M14.679 0c4.648 0 7.413 2.765 7.413 6.434s-2.765 6.434-7.413 6.434H12.33L24 24h-8.245l-8.88-8.44c-.636-.588-.93-1.273-.93-1.86 0-.831.587-1.565 1.713-1.883l4.574-1.224c1.737-.465 2.936-1.81 2.936-3.572 0-2.153-1.761-3.4-3.939-3.4H0V0z',
  },
  {
    name: 'Sentry',
    role: 'Error monitoring',
    slug: 'sentry',
  },
];

const StyledList = styled.ul`
  border-top: 1px solid ${themeCssVariables.border.color.medium};
  list-style: none;
  margin: ${themeCssVariables.spacing[5]} 0 ${themeCssVariables.spacing[2]};
  padding: 0;
`;

const StyledRow = styled.li`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  gap: ${themeCssVariables.spacing[4]};
  min-height: 52px;
  padding: ${themeCssVariables.spacing[3]} 2px;
`;

const StyledLogoCell = styled.span`
  align-items: center;
  display: flex;
  flex: none;
  height: 26px;
  width: 38px;

  & > img,
  & > svg {
    display: block;
    height: 24px;
    object-fit: contain;
    object-position: left center;
    width: auto;
    max-width: 34px;
  }
`;

const StyledName = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-size: 15px;
  font-weight: ${themeCssVariables.font.weight.medium};
  letter-spacing: -0.01em;
`;

const StyledRole = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: 13.5px;
  margin-left: auto;
  text-align: right;
`;

// Devicons filenames: most use "-icon", Stripe is the exception.
const PROVIDER_LOGO_FILES: Record<string, string> = {
  supabase: 'supabase-icon.svg',
  railway: 'railway-icon.svg',
  vercel: 'vercel-icon.svg',
  cloudflare: 'cloudflare-icon.svg',
  stripe: 'stripe.svg',
  sentry: 'sentry-icon.svg',
};

export const SubprocessorLogoGrid = ({
  items,
}: {
  items: SubprocessorLogo[];
}) => (
  <StyledList aria-label="Subprocessors">
    {items.map((provider) => (
      <StyledRow key={provider.name}>
        <StyledLogoCell>
          {provider.slug ? (
            <img
              src={`/images/providers/${PROVIDER_LOGO_FILES[provider.slug] ?? provider.slug}`}
              alt=""
              aria-hidden="true"
            />
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill={provider.color ?? 'currentColor'}
              aria-hidden="true"
            >
              <path d={provider.path} />
            </svg>
          )}
        </StyledLogoCell>
        <StyledName>{provider.name}</StyledName>
        <StyledRole>{provider.role}</StyledRole>
      </StyledRow>
    ))}
  </StyledList>
);
