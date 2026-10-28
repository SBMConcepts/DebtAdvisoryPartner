# --- STAGE 1: BUILD ARCHITECTURE ---
    FROM node:22-alpine AS builder
    WORKDIR /server
    
    # Copy root configuration layouts
    COPY package*.json ./
    COPY tsconfig*.json ./
    
    # Copy nested workspace structures
    COPY client/package*.json ./client/
    COPY server/package*.json ./server/
    COPY packages/financial-domain/package*.json ./packages/financial-domain/
    
    # Install exact dependency lock step
    RUN npm ci
    
    # Copy entire source architecture
    COPY packages/ ./packages/
    COPY server/ ./server/
    
    # Sequence building order safely
    RUN npm run build --workspace @dawn/financial-domain
    RUN npm run build --workspace server
    
    # --- STAGE 2: PRODUCTION RUNTIME ---
    FROM node:22-alpine AS runner
    WORKDIR /server
    ENV NODE_ENV=production
    
    COPY package*.json ./
    COPY --from=builder /server/node_modules ./node_modules
    COPY --from=builder /server/packages/financial-domain/dist ./packages/financial-domain/dist
    COPY --from=builder /server/server/dist ./server/dist
    COPY --from=builder /server/server/package*.json ./server/
    
    EXPOSE 3000
    CMD ["npm", "run", "start:prod", "--workspace=server"]
    