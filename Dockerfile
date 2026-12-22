# Étape 1 : l'atelier, on installe tout et on build
FROM node:22-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY frontend/package*.json ./frontend/
RUN npm ci --prefix frontend
COPY . .
RUN npm run build
RUN npm run build --prefix frontend

# Étape 2 : l'image finale, juste le nécessaire
FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY --from=build /app/frontend/dist ./frontend/dist
USER node
CMD ["node", "dist/index.js"]