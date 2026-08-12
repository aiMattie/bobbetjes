# Stage 1: Install dependencies
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps

# Stage 2: Build the application
FROM node:22-alpine AS builder
WORKDIR /app
ARG NEXT_PUBLIC_REQUIRE_LOGIN
ENV NEXT_PUBLIC_REQUIRE_LOGIN=$NEXT_PUBLIC_REQUIRE_LOGIN
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build

# Stage 3: Production runner
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN apk add --no-cache git openssh-client tmux
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy standalone build (includes minimal node_modules)
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

# Copy worker entrypoint
COPY --from=builder /app/worker.ts ./worker.ts

# Copy Prisma + DB driver files
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder /app/app/generated ./app/generated

# Copy full node_modules for prisma migrate + pg adapter runtime
COPY --from=builder /app/node_modules ./node_modules

COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh

# Ensure data directories exist and are writable
RUN mkdir -p /app/data/enrichment/candidates /app/data/enrichment/patterns /app/data/cli-profiles && \
    chown -R nextjs:nodejs /app/data

# Install CLI tools for OAuth login
RUN npm install -g @anthropic-ai/claude-code @openai/codex tsx

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

ENTRYPOINT ["./docker-entrypoint.sh"]
