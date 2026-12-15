import { MARKETPLACE_APP_MCP_SERVER_URL_PLACEHOLDER } from 'twenty-shared/application';

import { MARKETPLACE_CONNECT_LISTING_UNIVERSAL_IDENTIFIERS } from 'src/engine/core-modules/application/application-marketplace/constants/marketplace-connect-listing-universal-identifiers.constant';
import { type MarketplaceConnectListing } from 'src/engine/core-modules/application/application-marketplace/types/marketplace-connect-listing.type';
import { TWENTY_CLI_APPLICATION_REGISTRATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-cli-application-registration.constant';

export const MARKETPLACE_CONNECT_LISTINGS: MarketplaceConnectListing[] = [
  {
    universalIdentifier:
      MARKETPLACE_CONNECT_LISTING_UNIVERSAL_IDENTIFIERS.CLAUDE,
    name: 'Claude',
    description:
      'Search, create and update your Wilenny records from a Claude conversation.',
    aboutDescription:
      'Connect Claude to Wilenny to work with your records from a conversation. Each member connects their own Claude account, and Claude acts with that member’s permissions.',
    author: 'Anthropic',
    category: 'Productivity',
    logoPath: '/images/oauth-clients/claude.webp',
    coverImagePath: '/images/oauth-clients/covers/claude.webp',
    websiteUrl: 'https://claude.ai',
    connectUrl: `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Wilenny&connectorUrl=${MARKETPLACE_APP_MCP_SERVER_URL_PLACEHOLDER}`,
  },
  {
    universalIdentifier:
      MARKETPLACE_CONNECT_LISTING_UNIVERSAL_IDENTIFIERS.CHATGPT,
    name: 'ChatGPT',
    description:
      'Search, create and update your Wilenny records from a ChatGPT conversation.',
    aboutDescription:
      'Connect ChatGPT to Wilenny to work with your records from a conversation. Each member connects their own ChatGPT account, and ChatGPT acts with that member’s permissions.',
    author: 'OpenAI',
    category: 'Productivity',
    logoPath: '/images/oauth-clients/chatgpt.webp',
    coverImagePath: '/images/oauth-clients/covers/chatgpt.webp',
    websiteUrl: 'https://chatgpt.com',
    connectUrl: 'https://chatgpt.com',
  },
  {
    universalIdentifier:
      MARKETPLACE_CONNECT_LISTING_UNIVERSAL_IDENTIFIERS.TWENTY_CLI,
    name: TWENTY_CLI_APPLICATION_REGISTRATION.name,
    description: 'Build, run and deploy Wilenny apps from your terminal.',
    aboutDescription:
      'The Wilenny CLI scaffolds an app, runs it against your workspace while you develop, and deploys it. You sign in from the terminal, and the CLI acts with your permissions.',
    author: 'Wilenny',
    category: 'Developer tools',
    logoPath: '/images/oauth-clients/twenty-cli.svg',
    coverImagePath: '/images/oauth-clients/covers/twenty-cli.webp',
    websiteUrl: 'https://wilenny.com',
    connectUrl: 'https://wilenny.com',
  },
];
