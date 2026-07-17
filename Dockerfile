# ---- Build Stage ----
FROM node:23-alpine AS builder

WORKDIR /app

# Configure npm for SSL and transient network retries
RUN npm config set strict-ssl false \
  && npm config set fetch-retries 5 \
  && npm config set fetch-retry-mintimeout 20000 \
  && npm config set fetch-retry-maxtimeout 120000

# Install dependencies (includes devDeps like tsx for seeding).
# Prisma is generated after the schema is copied so dependency install can stay cached.
COPY package.json package-lock.json* ./
RUN npm ci --ignore-scripts
# Alpine-specific: explicitly install the native binary that npm ci may skip.
# Keep the same Dockerfile usable on ARM64 Macs and x86_64 production hosts.
RUN case "$(uname -m)" in \
      x86_64) npm install lightningcss-linux-x64-musl --no-save ;; \
      aarch64|arm64) npm install lightningcss-linux-arm64-musl --no-save ;; \
      *) echo "Unsupported container architecture: $(uname -m)" >&2; exit 1 ;; \
    esac

COPY prisma ./prisma
RUN npx prisma generate

# Copy source
COPY . .

# Webpack keeps production image builds compatible with Alpine linux/arm64.
RUN npm run build -- --webpack

# ---- Production Stage ----
FROM node:23-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy built assets
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

# Copy Prisma CLI for migrations in entrypoint
COPY --from=builder /app/node_modules/prisma ./node_modules/prisma
COPY --from=builder /app/node_modules/.bin/prisma /usr/local/bin/prisma

# Copy seed dependencies
COPY --from=builder /app/node_modules/tsx ./node_modules/tsx
COPY --from=builder /app/node_modules/typescript ./node_modules/typescript
COPY --from=builder /app/node_modules/get-tsconfig ./node_modules/get-tsconfig
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/content ./content

# Copy entrypoint
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# Create uploads directory
RUN mkdir -p /app/public/uploads && chown nextjs:nodejs /app/public/uploads

USER nextjs

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
ENV PRISMA_SKIP_VALIDATE=true

ENTRYPOINT ["/entrypoint.sh"]
