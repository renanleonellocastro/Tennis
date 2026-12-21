# The stats service image. Build from the repository root, because the service serves the web viewer's code:
#   docker build -f service/Dockerfile -t tennis-stats .
# Multiarch (amd64 and arm64) through the official Node image; no npm packages at run time.
FROM node:24-alpine

ENV NODE_ENV=production \
    TENNIS_STATS_HOST=0.0.0.0 \
    TENNIS_STATS_PORT=8080 \
    TENNIS_STATS_DATABASE=/data/tennis-stats.sqlite

WORKDIR /app
COPY viewer/js viewer/js
COPY viewer/css viewer/css
COPY viewer/fonts viewer/fonts
COPY service/package.json service/
COPY service/src service/src
COPY service/public service/public

RUN mkdir -p /data && chown node:node /data
USER node
VOLUME ["/data"]
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s CMD ["node", "-e", "fetch('http://127.0.0.1:8080/healthz').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "service/src/main.js"]
