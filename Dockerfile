# Built on GitHub Actions runners (7 GB RAM) — never on the 2GB VM itself.

FROM node:20-slim AS builder
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# NEXT_PUBLIC_* vars are baked into the client bundle at build time, not read
# at container start — passed as build args so each deploy can point at the
# right backend URL/OAuth client without rebuilding the Dockerfile itself.
ARG NEXT_PUBLIC_API_BASE_URL
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID
RUN npm run build

FROM node:20-slim

RUN groupadd --system app && useradd --system --gid app --no-create-home app
WORKDIR /app
# `output: "standalone"` (next.config.ts) bundles only the files node
# server.js actually needs — public/ and .next/static aren't included
# automatically and must be copied in separately.
COPY --from=builder /build/.next/standalone ./
COPY --from=builder /build/.next/static ./.next/static
COPY --from=builder /build/public ./public
RUN chown -R app:app /app

USER app
ENV PORT=3000 HOSTNAME=0.0.0.0
EXPOSE 3000

CMD ["node", "server.js"]
