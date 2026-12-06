FROM node:24-bookworm-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./
COPY client/package.json client/package.json
COPY server/package.json server/package.json
COPY packages/financial-domain/package.json packages/financial-domain/package.json

RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund --workspace server --workspace @dawn/financial-domain --include-workspace-root=true

COPY . .

RUN npm run build --workspace @dawn/financial-domain && npm exec --workspace server -- nest build

FROM build AS migrator

CMD ["npm", "exec", "--workspace", "server", "--", "prisma", "db", "migrate", "--to", "prod"]

FROM node:24-bookworm-slim AS production-deps

WORKDIR /app
COPY package.json package-lock.json ./
COPY client/package.json client/package.json
COPY server/package.json server/package.json
COPY packages/financial-domain/package.json packages/financial-domain/package.json

RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --no-audit --no-fund --workspace server --workspace @dawn/financial-domain --include-workspace-root=false

FROM node:24-bookworm-slim AS api

ENV NODE_ENV=production
WORKDIR /app

COPY --from=production-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/server/package.json ./server/package.json
COPY --from=build --chown=node:node /app/server/dist ./server/dist
COPY --from=build --chown=node:node /app/packages/financial-domain/package.json ./packages/financial-domain/package.json
COPY --from=build --chown=node:node /app/packages/financial-domain/dist ./packages/financial-domain/dist

USER node
WORKDIR /app
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/').then((response) => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server/dist/src/main.js"]