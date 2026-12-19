import { styled } from '@linaria/react';

import { type McpCatalogEntry } from '@/settings/mcp/constants/McpCatalog';
import { themeCssVariables } from 'twenty-ui/theme';

type StyledLogoTileProps = {
  needsLightTile?: boolean;
  size: number;
};

const StyledLogoTile = styled.div<StyledLogoTileProps>`
  align-items: center;
  background: ${({ needsLightTile }) =>
    needsLightTile ? '#ffffff' : 'transparent'};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${({ size }) => Math.max(10, Math.round(size * 0.28))}px;
  display: flex;
  flex: none;
  height: ${({ size }) => size}px;
  justify-content: center;
  overflow: hidden;
  width: ${({ size }) => size}px;
`;

const StyledLogoImage = styled.img`
  display: block;
  height: 72%;
  object-fit: contain;
  width: 72%;
`;

const StyledFallbackImage = styled.img`
  display: block;
  height: 72%;
  object-fit: contain;
  opacity: 0.45;
  width: 72%;
`;

type McpCatalogLogoProps = {
  entry: McpCatalogEntry;
  size?: number;
};

// Real Devicons logo per app. When an app has no saved logo, the muted
// Wilenny creature shows. Never a letter monogram.
export const McpCatalogLogo = ({
  entry,
  size = 40,
}: McpCatalogLogoProps) => (
  <StyledLogoTile
    needsLightTile={entry.logoNeedsLightTile}
    size={size}
    aria-hidden="true"
  >
    {entry.logoFile ? (
      <StyledLogoImage
        src={`/images/providers/${entry.logoFile}`}
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        decoding="async"
      />
    ) : (
      <StyledFallbackImage
        src={`${window.location.origin}/images/branding/wilenny-creature-512.png`}
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        decoding="async"
      />
    )}
  </StyledLogoTile>
);
