# Multi-stage Dockerfile for AutoSGS Web Portal (Static Bookmarklet + Extension ZIP + Sandbox)
FROM oven/bun:1-alpine AS builder
WORKDIR /src

COPY web/package.json web/bun.lock ./web/
RUN cd web && bun install --frozen-lockfile

COPY assets/icon.png ./assets/icon.png
COPY web/ ./web/
RUN cd web && bun run build

FROM nginx:1.27-alpine AS runner
COPY web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /src/web/dist/portal /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
