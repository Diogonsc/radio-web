# syntax=docker/dockerfile:1
# TMG Rádio Web — Next.js standalone, multi-stage, usuário não-root.
#
# NEXT_PUBLIC_* são embutidas no build: passe como build args, ex.:
#   docker build \
#     --build-arg NEXT_PUBLIC_API_URL=https://api.tmgradio.com.br \
#     --build-arg NEXT_PUBLIC_STREAM_URL=https://stream.tmgradio.com.br/listen/tmg/radio.mp3 \
#     -t tmg-radio-web .

FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG NEXT_PUBLIC_API_URL=http://localhost:3002
ARG NEXT_PUBLIC_STREAM_URL=http://localhost:8000/listen/tmg/radio.mp3
ARG NEXT_PUBLIC_NOWPLAYING_URL=
ARG NEXT_PUBLIC_SITE_NAME="TMG Rádio Web"
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_STREAM_URL=$NEXT_PUBLIC_STREAM_URL \
    NEXT_PUBLIC_NOWPLAYING_URL=$NEXT_PUBLIC_NOWPLAYING_URL \
    NEXT_PUBLIC_SITE_NAME=$NEXT_PUBLIC_SITE_NAME \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nextjs
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/ || exit 1
CMD ["node", "server.js"]
