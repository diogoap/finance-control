# Build the Vue frontend in a separate stage so prod images don't depend
# on a host-built web/dist (the server just clones + composes).
FROM node:20 AS web-builder
# npm registry; override with a build arg when the public one is unreachable
ARG NPM_CONFIG_REGISTRY=https://registry.npmjs.org/
WORKDIR /web
COPY web/package.json web/.npmrc ./
RUN npm install --no-audit --no-fund
COPY web/ ./
RUN npm run build

# Server: dependencies + source. Local dev (docker-compose.yml) stops here:
# it mounts the repo over /web and runs Vite in its own container, so the
# web build above would be wasted work.
FROM node:20 AS server
ARG NPM_CONFIG_REGISTRY=https://registry.npmjs.org/
WORKDIR /web
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
CMD [ "node", "server.js" ]

# Production image (default target): server plus the built frontend.
FROM server AS production
COPY --from=web-builder /web/dist ./web/dist
