# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS build
WORKDIR /app/web
RUN npm install --global pnpm@12.11.2
COPY web/package.json web/pnpm-lock.yaml web/pnpm-workspace.yaml ./
RUN --mount=type=cache,target=/pnpm/store \
    pnpm install --frozen-lockfile --store-dir=/pnpm/store
COPY web .
# The frontend preview imports this shared sample data, not a database.
COPY api/src/cubench_api/preview_history.json /app/api/src/cubench_api/preview_history.json
ARG CUBENCH_VERSION=local
ENV CUBENCH_VERSION=$CUBENCH_VERSION
RUN pnpm run build

FROM caddy:2-alpine
COPY web/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/web/dist /srv
EXPOSE 80
