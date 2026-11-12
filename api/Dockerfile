# ---- build: compila TypeScript y genera el cliente de Prisma ----
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- runtime ----
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
# `prisma` (CLI) es dependencia de producción: hace falta para `migrate deploy` al arrancar.
# El cliente de Prisma 7 es TypeScript puro (sin binarios de motor), no depende de openssl.
RUN npm ci --omit=dev && npm cache clean --force
COPY prisma ./prisma
COPY prisma.config.ts ./
COPY --from=build /app/dist ./dist
# El volumen de compose se monta en /app/uploads y hereda este dueño
RUN mkdir uploads && chown node:node uploads
USER node
EXPOSE 3000
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
