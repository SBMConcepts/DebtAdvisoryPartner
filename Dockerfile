# syntax=docker/dockerfile:1
FROM node:22-bookworm-slim AS base
WORKDIR /app

FROM base AS dependencies
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
 && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
COPY client/package.json ./client/package.json
COPY server/package.json ./server/package.json
COPY packages/financial-domain/package.json ./packages/financial-domain/package.json
RUN npm ci \
 && mkdir -p /app/client/node_modules/@tailwindcss/oxide-linux-x64-gnu \
 && npm pack @tailwindcss/oxide-linux-x64-gnu@4.2.4 --pack-destination /tmp \
 && tar -xzf /tmp/tailwindcss-oxide-linux-x64-gnu-4.2.4.tgz -C /app/client/node_modules/@tailwindcss/oxide-linux-x64-gnu --strip-components=1 \
 && rm -f /tmp/tailwindcss-oxide-linux-x64-gnu-4.2.4.tgz

FROM dependencies AS build
COPY . .
ARG AUTH_API_ORIGIN=http://server:3000
ENV AUTH_API_ORIGIN=${AUTH_API_ORIGIN}
RUN npm run build --workspace @dawn/financial-domain \
 && npx tsc --project server/tsconfig.build.json --rootDir server --outDir server/dist --declaration false --incremental false --module commonjs --moduleResolution node \
 && printf '{"type":"commonjs"}' > server/dist/package.json \
 && npm run build:next --workspace client

FROM build AS production-dependencies
RUN npm prune --omit=dev

FROM base AS api
ENV NODE_ENV=production
ENV PORT=3000
COPY --from=production-dependencies /app/node_modules ./node_modules
COPY package.json package-lock.json ./
COPY server/package.json ./server/package.json
COPY packages/financial-domain/package.json ./packages/financial-domain/package.json
COPY --from=build /app/server/dist ./server/dist
COPY --from=build /app/packages/financial-domain/dist ./packages/financial-domain/dist
EXPOSE 3000
USER node
CMD ["node", "server/dist/src/main.js"]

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
