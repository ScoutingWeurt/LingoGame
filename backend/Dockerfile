FROM node:24-alpine AS development
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
FROM development AS build
RUN npm run build
RUN npm prune --omit=dev
FROM node:24-alpine
WORKDIR /app
RUN mkdir /data && chown node:node /data
COPY --from=build /app/node_modules ./node_modules
COPY package.json ./
COPY --from=build /app/dist ./dist
USER node
CMD ["node","dist/main.js"]
