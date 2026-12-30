# syntax=docker/dockerfile:1
FROM node:24.11.0-bookworm-slim AS builder

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund --ignore-scripts

COPY index.html tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts tailwind.config.ts postcss.config.js components.json ./
COPY public/ ./public/
COPY src/ ./src/
RUN npm run build

FROM caddy:2.11.9-alpine

COPY docker/Caddyfile /etc/caddy/Caddyfile
COPY --from=builder /app/dist /srv

EXPOSE 80

HEALTHCHECK --interval=5s --timeout=3s --start-period=3s --retries=10 \
    CMD wget -qO- http://127.0.0.1/ >/dev/null 2>&1 || exit 1
