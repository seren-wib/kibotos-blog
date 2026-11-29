# Blog image (SDD 4.9.1). The build runs before this file: `npm ci`, `npm run build`, then
# `npm ci --omit=dev` (CI) or `npm prune --omit=dev` (build Job), so the context already holds the build
# output and production node_modules. This file only copies them. .dockerignore keeps everything else out,
# including the content folder, env files and tests.

# Node.js 24 LTS, Debian slim, pinned by digest (NFR-39). Upgrading Node.js is this one line.
FROM node:24-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000

WORKDIR /app

# Files stay owned by root and read-only for the `node` user. The only writable path is /app/.next/cache,
# which the cluster mounts as an emptyDir (SDD 4.9.8).
COPY package.json next.config.ts ./
# `next start` loads next.config.ts again, so the files it imports come too. They import nothing.
COPY src/redirects/legacy.ts ./src/redirects/legacy.ts
COPY src/seo/headers.ts ./src/seo/headers.ts
COPY node_modules ./node_modules
COPY public ./public
COPY .next ./.next

USER node
EXPOSE 3000

CMD ["sh", "-c", "exec node node_modules/next/dist/bin/next start -H 0.0.0.0 -p \"$PORT\""]
