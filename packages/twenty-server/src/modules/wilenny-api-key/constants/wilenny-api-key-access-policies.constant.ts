import { PermissionFlagType } from 'twenty-shared/constants';

import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

// Wilenny API key management (pieza 11b).
//
// - Session login only (userSession standard). API keys, OAuth clients
//   and applications can never manage Wilenny keys, so a key cannot
//   create or escalate other keys.
// - Requires the existing API_KEYS_AND_WEBHOOKS permission flag, the
//   same flag the built-in Twenty API keys use. In the default roles
//   this flag belongs to administrators; members do not have it.
// - Validation (POST /wilenny-api-keys/validate) is intentionally not
//   covered by an access policy: it is called by a program presenting
//   the key itself, so there is no session and no other authentication
//   to check. It only answers whether the key is valid and who owns
//   it; it grants nothing by itself and never returns the hash.
export const WILENNY_API_KEY_MANAGEMENT_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: false,
      playground: false,
      workspaceAgnostic: false,
    },
    apiKey: false,
    oauthClient: false,
    application: false,
  },
  requiredPermissionFlags: [PermissionFlagType.API_KEYS_AND_WEBHOOKS],
};
