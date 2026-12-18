#!/bin/bash
set -e

# Configurações
DEPLOY_PATH="/var/www/nova_frontend"
CONTAINER_NAME="nova_web"
DOCKER_IMAGE_NAME="nova_frontend"
COMPOSE_FILE="$DEPLOY_PATH/docker-compose.app.yml"

# URL pública da API (embutida no bundle pelo Vite em tempo de build)
VITE_API_URL="${VITE_API_URL:-https://nova.example.com:9051/api}"

# Gera docker-compose de produção
rm -f "$COMPOSE_FILE"
cat > "$COMPOSE_FILE" <<EOL
version: '3.8'

services:
  frontend:
    image: nova_frontend
    container_name: nova_web
    restart: unless-stopped
    ports:
      - "127.0.0.1:9052:80"
EOL

echo "Build da imagem Docker da aplicação (API: $VITE_API_URL)"
docker build \
  --build-arg VITE_API_URL="$VITE_API_URL" \
  --build-arg VITE_SESSION_INSTANCE=production \
  -t "$DOCKER_IMAGE_NAME" .

echo "Removendo container da aplicação antigo"
docker rm -f "$CONTAINER_NAME" || true

echo "Criando novo container da aplicação"
docker compose -f "$COMPOSE_FILE" up -d

echo "Removendo recursos Docker não utilizados"
docker image prune -a -f

echo "✅ Processo finalizado com sucesso!"
