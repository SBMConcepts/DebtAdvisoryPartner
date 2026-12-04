# syntax=docker/dockerfile:1
FROM node:22-alpine AS base
WORKDIR /app

# Install once from lockfile and workspace manifests for cache-friendly builds.
FROM base AS dependencies
RUN apk add --no-cache python3 make g++
COPY package.json package-lock.json ./
COPY client/package.json ./client/package.json
COPY server/package.json ./server/package.json
COPY packages/financial-domain/package.json ./packages/financial-domain/package.json
RUN npm ci

FROM dependencies AS build
COPY . .
ARG AUTH_API_ORIGIN=http://server:3000
ENV AUTH_API_ORIGIN=${AUTH_API_ORIGIN}
RUN npm run build --workspace @dawn/financial-domain \
 && npm run build --workspace server \
 && npm run build:next --workspace client

# Retain runtime dependencies while excluding development-only packages.
FROM build AS production-dependencies
RUN npm prune --omit=dev

FROM base AS api
ENV NODE_ENV=production
COPY --from=production-dependencies /app/node_modules ./node_modules
COPY package.json package-lock.json ./
COPY server/package.json ./server/package.json
COPY packages/financial-domain/package.json ./packages/financial-domain/package.json
COPY --from=build /app/server/dist ./server/dist
COPY --from=build /app/packages/financial-domain/dist ./packages/financial-domain/dist
EXPOSE 3000
USER node
CMD ["npm", "run", "start:prod", "--workspace=server"]

FROM base AS web
ENV NODE_ENV=production
COPY --from=production-dependencies /app/node_modules ./node_modules
COPY package.json package-lock.json ./
COPY client/package.json ./client/package.json
COPY packages/financial-domain/package.json ./packages/financial-domain/package.json
COPY --from=build /app/client/.next ./client/.next
COPY --from=build /app/client/public ./client/public
COPY --from=build /app/client/next.config.ts ./client/next.config.ts
COPY --from=build /app/packages/financial-domain/dist ./packages/financial-domain/dist
EXPOSE 3001
USER node
CMD ["npm", "run", "start", "--workspace=client", "--", "--hostname", "0.0.0.0", "--port", "3001"]
