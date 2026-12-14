FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_USE_MOCK=false
ENV VITE_USE_MOCK=$VITE_USE_MOCK
RUN npm run build

FROM nginx:alpine
# The config is a template rendered at start-up (nginx/default.conf.template).
# These defaults fit docker compose; on Render, PORT comes from the platform and
# BACKEND_URL is the backend's public URL.
ENV PORT=80 \
    BACKEND_URL=http://backend:8080 \
    NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1 \
    NGINX_ENVSUBST_FILTER="^(PORT|BACKEND_URL|NGINX_LOCAL_RESOLVERS)\$"
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY docker-entrypoint.d/10-backend-url.envsh /docker-entrypoint.d/10-backend-url.envsh
# Strip CR in case the files were checked out with Windows line endings
RUN sed -i 's/\r$//' /etc/nginx/templates/default.conf.template /docker-entrypoint.d/10-backend-url.envsh \
    && chmod +x /docker-entrypoint.d/10-backend-url.envsh
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
