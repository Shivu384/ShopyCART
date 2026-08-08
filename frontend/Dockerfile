# =============================================================================
# frontend/Dockerfile — ShopyCart Next.js frontend (production multi-stage)
#
# Stage 1  deps     : install node_modules
# Stage 2  builder  : run next build (outputs .next/standalone)
# Stage 3  runner   : slim node image, copy only standalone output, non-root user
#
# Requires: next.config.ts must have output: 'standalone'
# =============================================================================

# ── Stage 1: Dependencies ────────────────────────────────────────────────────
FROM node:20-alpine AS deps

# libc6-compat for some native node modules
RUN apk add --no-cache libc6-compat

WORKDIR /app

# Copy package files only — cached until package.json or lockfile change
COPY package.json package-lock.json ./
RUN npm ci --only=production=false


# ── Stage 2: Builder ─────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Copy node_modules from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy all source files
COPY . .

# Disable Next.js telemetry during build
ENV NEXT_TELEMETRY_DISABLED=1

# Build the application — outputs to .next/standalone (configured in next.config.ts)
RUN npm run build


# ── Stage 3: Runner ──────────────────────────────────────────────────────────
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Create non-root user for security
RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

# Copy only the standalone output (drastically reduces image size)
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# next start is replaced by node server.js in standalone mode
CMD ["node", "server.js"]
