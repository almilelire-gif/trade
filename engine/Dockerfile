# Motor de noticias de Inversum. Se construye desde la raíz del repositorio
# para reutilizar el código de análisis de la web (src/services/nlp, src/lib).
FROM node:22-bookworm-slim

ENV NODE_ENV=production
WORKDIR /app/engine

COPY engine/package.json engine/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY src/lib/assets.ts src/lib/random.ts src/lib/types.ts /app/src/lib/
COPY src/services/nlp /app/src/services/nlp
COPY engine/tsconfig.json ./
COPY engine/migrations ./migrations
COPY engine/src ./src

CMD ["node", "--import", "tsx", "src/index.ts"]
