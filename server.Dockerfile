# syntax=docker/dockerfile:1
FROM node:22-bookworm-slim AS builder
WORKDIR /app

COPY package.json package-lock.json ./
COPY client/package.json ./client/package.json
COPY server/package.json ./server/package.json
COPY packages/financial-domain/package.json ./packages/financial-domain/package.json
RUN npm ci

COPY . .
RUN npm run build --workspace @dawn/financial-domain \
 && npx tsc --project server/tsconfig.build.json --rootDir server --outDir server/dist --declaration false --incremental false --module preserve --moduleResolution bundler --target ES2023

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

COPY package.json package-lock.json ./
COPY server/package.json ./server/package.json
COPY packages/financial-domain/package.json ./packages/financial-domain/package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/financial-domain/dist ./packages/financial-domain/dist
COPY --from=builder /app/server/dist ./server/dist

EXPOSE 3000
USER node
CMD ["node", "server/dist/src/main.js"]
    