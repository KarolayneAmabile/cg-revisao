# Imagem de produção: o servidor Node (sem dependências) entrega o site estático e
# guarda o progresso dos cartões em /data (volume). O HTTPS fica com o Caddy do
# calico, na frente deste contêiner (ver deploy/compose.yml e deploy/Caddyfile.calico).
FROM node:22-alpine
ENV NODE_ENV=production \
    PORT=3000 \
    DATA_DIR=/data \
    SITE_DIR=/app/site
WORKDIR /app
COPY package.json ./
COPY server ./server
COPY site ./site
RUN mkdir -p /data/progress && chown -R node:node /data
USER node
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -q -O /dev/null http://localhost:3000/api/health || exit 1
CMD ["node", "server/server.js"]
