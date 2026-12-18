#!/bin/bash
set -e

# Configurações
DEPLOY_PATH="/var/www/nova/nova_frontend"
CONTAINER_NAME="nova_web"
DOCKER_IMAGE_NAME="nova_frontend"
COMPOSE_FILE="$DEPLOY_PATH/docker-compose.app.yml"

# Gera docker-compose de produção
rm -f "$COMPOSE_FILE"
cat > "$COMPOSE_FILE" <<EOL
version: '3.8'

services:
  frontend:
    image: nova_frontend
    container_name: nova_web
    volumes:
      - ./.env.staging:/var/www/app/.env
    ports:
      - "127.0.0.1:9062:80"
EOL

echo "Build da imagem Docker da aplicação"
docker build -t "$DOCKER_IMAGE_NAME" .

echo "Removendo container da aplicação antigo"
docker rm -f "$CONTAINER_NAME" || true

echo "Criando novo container da aplicação"
docker-compose -f "$COMPOSE_FILE" up -d

echo "Removendo recursos Docker não utilizados"
docker image prune -a -f
docker system prune -f

echo "✅ Processo finalizado com sucesso!"
