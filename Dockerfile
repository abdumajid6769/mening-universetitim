FROM node:24-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY backend/package.json backend/package-lock.json ./backend/
RUN npm ci --prefix backend --omit=dev --ignore-scripts
COPY backend/ ./backend/
COPY frontend/ ./frontend/

USER node
EXPOSE 8080
CMD ["node", "backend/server.mjs"]
