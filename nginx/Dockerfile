# Production Nginx image. Build context is the repo root (see docker-compose.prod.yml).

# Stage 1: build the React app into /app/dist
FROM node:24-alpine AS build
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ .
RUN npm run build

# Stage 2: Nginx serves the build and proxies Django routes
FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx/prod.conf /etc/nginx/conf.d/default.conf
COPY nginx/replog-locations.conf /etc/nginx/snippets/replog-locations.conf
