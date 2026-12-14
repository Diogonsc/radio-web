#!/usr/bin/env bash
# Restore a partir de um backup gerado por scripts/backup.sh.
# Uso: ./scripts/restore.sh <db-AAAAMMDD-HHMMSS.sql.gz> [podcasts-....tar.gz] [azuracast-....tar.gz]
# ATENÇÃO: sobrescreve o banco atual. Teste antes em ambiente separado.
set -euo pipefail
cd "$(dirname "$0")/../tmg-radio-api"
DB_FILE="${1:?Informe o arquivo .sql.gz do banco}"
[ -f .env ] && set -a && . ./.env && set +a

read -r -p "Isso sobrescreve o banco atual. Digite RESTAURAR para continuar: " CONFIRM
[ "$CONFIRM" = "RESTAURAR" ] || { echo "Cancelado."; exit 1; }

echo "==> Restaurando banco"
gunzip -c "$DB_FILE" | docker compose exec -T postgres psql -U "${DB_USER:?}" -d tmg_radio

if [ -n "${2:-}" ]; then
  echo "==> Restaurando uploads de podcast"
  VOL="$(docker volume ls -q | grep podcast_uploads | head -1)"
  docker run --rm -v "$VOL":/data -v "$(cd "$(dirname "$2")" && pwd)":/backup alpine \
    sh -c "rm -rf /data/* && tar xzf /backup/$(basename "$2") -C /data"
fi
if [ -n "${3:-}" ]; then
  echo "==> Restaurando dados do AzuraCast (pare o serviço antes em produção)"
  VOL="$(docker volume ls -q | grep azuracast_data | head -1)"
  docker compose stop azuracast
  docker run --rm -v "$VOL":/data -v "$(cd "$(dirname "$3")" && pwd)":/backup alpine \
    sh -c "tar xzf /backup/$(basename "$3") -C /data"
  docker compose up -d azuracast
fi
echo "✅ Restore concluído. Verifique /api/health e o stream."
