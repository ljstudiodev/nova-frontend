FROM node:20-bookworm AS build

# Dependências do sistema
RUN apt-get update && apt-get install -y \
    git \
    bash \
    curl \
    nginx \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /var/www/app

# Dependências da aplicação
COPY package.json package-lock.json ./
RUN npm ci

# Código da aplicação
COPY . .

# Variáveis de ambiente para o build do Vite
ARG VITE_API_URL=http://172.27.8.111:9051/api
ARG VITE_APP_NAME="Nova"
ARG VITE_SESSION_INSTANCE=development
ARG VITE_LOGO_PATH=/images/acme/logo.svg
ARG VITE_PRIMARY_COLOR=#0EA5E9
ARG VITE_TENANT=acme

ENV VITE_API_URL=$VITE_API_URL
ENV VITE_APP_NAME=$VITE_APP_NAME
ENV VITE_SESSION_INSTANCE=$VITE_SESSION_INSTANCE
ENV VITE_LOGO_PATH=$VITE_LOGO_PATH
ENV VITE_PRIMARY_COLOR=$VITE_PRIMARY_COLOR
ENV VITE_TENANT=$VITE_TENANT

# Build de produção
RUN npm run build

# Imagem final com Nginx
FROM nginx:stable-bookworm

WORKDIR /var/www/app

# Arquivos estáticos do build
COPY --from=build /var/www/app/dist /var/www/app

# Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf
RUN rm -f /etc/nginx/sites-enabled/default

EXPOSE 80

# Start (sem supervisor)
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh
ENTRYPOINT ["/entrypoint.sh"]
