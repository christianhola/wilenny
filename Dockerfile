# Wilenny backend (Twenty server) — build for Railway.
#
# The server is part of a Yarn monorepo and at runtime imports the
# workspace packages twenty-shared, twenty-emails, twenty-client-sdk,
# twenty-sdk and twenty-ui, so the image keeps the whole monorepo tree
# (node_modules included) instead of only packages/twenty-server.
#
# Start command (see railway.json): this image runs migrations
# (setup-db + instance commands) and then starts the server on $PORT.
# The queue worker uses the SAME image with a different start command.

FROM node:26.13.1-bookworm-slim

# git is needed by Yarn for a few patched/git dependencies at install time.
RUN apt-get update && apt-get install -y --no-install-recommends git \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy the parts needed to install dependencies first (better layer cache).
# The full package.json list is required: workspaces are discovered from
# the root "workspaces" field, and Yarn 4 refuses a workspace whose
# package.json is missing.
COPY package.json yarn.lock .yarnrc.yml ./
COPY .yarn ./.yarn
COPY packages/twenty-front/package.json ./packages/twenty-front/package.json
COPY packages/twenty-server/package.json ./packages/twenty-server/package.json
COPY packages/twenty-emails/package.json ./packages/twenty-emails/package.json
COPY packages/twenty-ui/package.json ./packages/twenty-ui/package.json
COPY packages/twenty-utils/package.json ./packages/twenty-utils/package.json
COPY packages/twenty-zapier/package.json ./packages/twenty-zapier/package.json
COPY packages/twenty-website/package.json ./packages/twenty-website/package.json
COPY packages/twenty-docs/package.json ./packages/twenty-docs/package.json
COPY packages/twenty-e2e-testing/package.json ./packages/twenty-e2e-testing/package.json
COPY packages/twenty-shared/package.json ./packages/twenty-shared/package.json
COPY packages/twenty-sdk/package.json ./packages/twenty-sdk/package.json
COPY packages/twenty-front-component-renderer/package.json ./packages/twenty-front-component-renderer/package.json
COPY packages/twenty-client-sdk/package.json ./packages/twenty-client-sdk/package.json
COPY packages/twenty-cli/package.json ./packages/twenty-cli/package.json
COPY packages/create-twenty-app/package.json ./packages/create-twenty-app/package.json
COPY packages/twenty-agent-skills/package.json ./packages/twenty-agent-skills/package.json
COPY packages/twenty-oxlint-rules/package.json ./packages/twenty-oxlint-rules/package.json
COPY packages/twenty-claude-skills/package.json ./packages/twenty-claude-skills/package.json
COPY packages/twenty-companion/package.json ./packages/twenty-companion/package.json
# twenty-server pins a local Yarn patch; its patch file must exist at install time.
COPY packages/twenty-server/patches ./packages/twenty-server/patches

# Install the whole workspace. Projects whose source was not copied
# cannot be built or run, but their dependencies install normally.
# Railway requires an explicit cache id that includes the service id.
RUN --mount=type=cache,id=s/5b569025-dbfd-4f2a-86da-635d97d3038d-/root/.yarn/berry/cache,target=/root/.yarn/berry/cache \
  node .yarn/releases/yarn-4.18.1.cjs install --immutable --mode=skip-build

# Copy the full sources of the server and of the workspace packages it
# imports at runtime, then build them in dependency order.
COPY packages/twenty-server ./packages/twenty-server
COPY packages/twenty-shared ./packages/twenty-shared
COPY packages/twenty-emails ./packages/twenty-emails
COPY packages/twenty-client-sdk ./packages/twenty-client-sdk
COPY packages/twenty-sdk ./packages/twenty-sdk
COPY packages/twenty-ui ./packages/twenty-ui
COPY packages/twenty-oxlint-rules ./packages/twenty-oxlint-rules
COPY tsconfig.base.json ./tsconfig.base.json
COPY nx.json ./nx.json
COPY jest.preset.js ./jest.preset.js

RUN node .yarn/releases/yarn-4.18.1.cjs nx run-many -t build \
  -p twenty-shared twenty-emails twenty-client-sdk twenty-sdk twenty-ui twenty-server

# Local file storage path (used when STORAGE_TYPE=local). On Railway this
# is ephemeral: files are lost on redeploy unless a volume is attached
# or S3 storage is configured. See RAILWAY-BACKEND.md.
RUN mkdir -p /data/storage

EXPOSE 3000

# Railway overrides this with the service startCommand (see railway.json),
# but keep a sane default so `docker run` also works.
# --dns-result-order=ipv4first: Supabase direct host resolves to IPv6 first;
# Railway egress has no IPv6 route (ENETUNREACH) and the app dies before HTTP.
CMD ["sh", "-c", "cd packages/twenty-server && node dist/database/scripts/setup-db.js && node dist/command/command.js run-instance-commands --force --include-slow && NODE_PORT=${PORT:-3000} node --dns-result-order=ipv4first --enable-source-maps dist/main"]
