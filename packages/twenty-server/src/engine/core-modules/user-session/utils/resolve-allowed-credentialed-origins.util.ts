import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isLoopbackHostname } from 'twenty-shared/utils';

import { NodeEnvironment } from 'src/engine/core-modules/twenty-config/interfaces/node-environment.interface';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

// Opaque schemes (file:, data:) serialise to "null", which would allowlist every sandboxed document.
const toOrigin = (url: string): string | undefined => {
  try {
    const parsedUrl = new URL(url);

    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      return undefined;
    }

    return parsedUrl.origin.toLowerCase();
  } catch {
    return undefined;
  }
};

const isLoopbackOrigin = (origin: string): boolean => {
  try {
    return isLoopbackHostname(new URL(origin).hostname);
  } catch {
    return false;
  }
};

// Wildcard patterns (e.g. "https://*.vercel.app") use "*" as a glob over the
// hostname so dynamically generated Vercel preview URLs can be allowlisted.
const originMatchesPattern = (origin: string, pattern: string): boolean => {
  if (!pattern.includes('*')) {
    return origin === pattern;
  }

  const escapedPattern = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
  const regexSource = '^' + escapedPattern.replace(/\*/g, '[^/]*') + '$';

  try {
    return new RegExp(regexSource).test(origin);
  } catch {
    return false;
  }
};

// A Set subclass so wildcard patterns stored in the set are matched by `has`
// in addition to exact origin strings, while keeping iterable/cache semantics.
class AllowedOriginsSet extends Set<string> {
  has(value: string): boolean {
    const normalizedValue = value.toLowerCase();

    if (super.has(normalizedValue)) {
      return true;
    }

    for (const candidate of this) {
      if (candidate.includes('*') && originMatchesPattern(normalizedValue, candidate)) {
        return true;
      }
    }

    return false;
  }
}

type AllowedOriginsSettings = {
  serverUrl: string;
  frontendUrl: string;
  authCookieAllowedOrigins: string;
  nodeEnvironment: NodeEnvironment;
};

let cachedAllowedOriginsSettings: AllowedOriginsSettings | undefined;
let cachedComputedAllowedOrigins: ReadonlySet<string> | undefined;

const isSameAllowedOriginsSettings = (
  allowedOriginsSettings: AllowedOriginsSettings,
  otherAllowedOriginsSettings: AllowedOriginsSettings,
): boolean =>
  allowedOriginsSettings.serverUrl === otherAllowedOriginsSettings.serverUrl &&
  allowedOriginsSettings.frontendUrl ===
    otherAllowedOriginsSettings.frontendUrl &&
  allowedOriginsSettings.authCookieAllowedOrigins ===
    otherAllowedOriginsSettings.authCookieAllowedOrigins &&
  allowedOriginsSettings.nodeEnvironment ===
    otherAllowedOriginsSettings.nodeEnvironment;

const computeAllowedCredentialedOrigins = ({
  serverUrl,
  frontendUrl,
  authCookieAllowedOrigins,
  nodeEnvironment,
}: AllowedOriginsSettings): ReadonlySet<string> => {
  const allowedOrigins = new AllowedOriginsSet();

  const derivedUrls = [serverUrl, frontendUrl];

  const explicitUrls = authCookieAllowedOrigins
    .split(',')
    .map((allowedOrigin) => allowedOrigin.trim());

  // SERVER_URL defaults to http://localhost:3000, which would hand any local page on that port a credentialed origin.
  const isProduction = nodeEnvironment === NodeEnvironment.PRODUCTION;

  for (const candidateUrl of [...derivedUrls, ...explicitUrls]) {
    if (!isNonEmptyString(candidateUrl)) {
      continue;
    }

    const origin = toOrigin(candidateUrl);

    if (!isNonEmptyString(origin)) {
      continue;
    }

    if (
      isProduction &&
      isLoopbackOrigin(origin) &&
      !explicitUrls.includes(candidateUrl)
    ) {
      continue;
    }

    allowedOrigins.add(origin);
  }

  return allowedOrigins;
};

export const resolveAllowedCredentialedOrigins = (
  twentyConfigService: Pick<TwentyConfigService, 'get'>,
): ReadonlySet<string> => {
  const allowedOriginsSettings: AllowedOriginsSettings = {
    serverUrl: twentyConfigService.get('SERVER_URL'),
    frontendUrl: twentyConfigService.get('FRONTEND_URL'),
    authCookieAllowedOrigins: twentyConfigService.get(
      'AUTH_COOKIE_ALLOWED_ORIGINS',
    ),
    nodeEnvironment: twentyConfigService.get('NODE_ENV'),
  };

  if (
    isDefined(cachedAllowedOriginsSettings) &&
    isDefined(cachedComputedAllowedOrigins) &&
    isSameAllowedOriginsSettings(
      cachedAllowedOriginsSettings,
      allowedOriginsSettings,
    )
  ) {
    return cachedComputedAllowedOrigins;
  }

  const allowedOrigins = computeAllowedCredentialedOrigins(
    allowedOriginsSettings,
  );

  cachedAllowedOriginsSettings = allowedOriginsSettings;
  cachedComputedAllowedOrigins = allowedOrigins;

  return allowedOrigins;
};