FROM node:22-bookworm-slim AS web-build

WORKDIR /workspace
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN VITE_API_URL= VITE_WHATSAPP_API_URL= VITE_WHATSAPP_QR_API_URL= npm run build:stage5

FROM node:22-bookworm-slim AS server-dependencies

WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

FROM node:22-bookworm-slim AS runtime

ENV NODE_ENV=production \
    PORT=3000 \
    SQLITE_PATH=/data/rewild.db \
    WHATSAPP_SESSION_DIR=/data/whatsapp-session \
    UPLOADS_DIR=/data/uploads \
    IMAGE_STORAGE=r2

WORKDIR /app
COPY server ./server
COPY --from=server-dependencies /app/server/node_modules ./server/node_modules
COPY --from=web-build /workspace/dist ./dist

EXPOSE 3000

CMD ["node", "--no-warnings", "server/index.js"]
