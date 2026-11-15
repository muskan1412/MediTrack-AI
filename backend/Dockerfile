# ==============================================================================
# MEDTRACK AI - Production Backend Dockerfile
# ==============================================================================
FROM node:20-alpine AS builder

WORKDIR /app

# Install build dependencies
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies and generate Prisma Client for Linux
RUN npm ci
RUN npx prisma generate

# Copy source code
COPY src ./src/
COPY uploads ./uploads/

# Production runner image
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5000

# Install OpenSSL for Prisma engine compatibility on Alpine
RUN apk add --no-cache openssl

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules/
COPY --from=builder /app/src ./src/
COPY --from=builder /app/prisma ./prisma/
COPY --from=builder /app/uploads ./uploads/

EXPOSE 5000

CMD ["node", "src/server.js"]
