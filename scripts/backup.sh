#!/usr/bin/env bash
# Backup: banco (pg_dump), uploads de podcast e dados do AzuraCast.
# Uso: ./scripts/backup.sh [diretorio-destino]   (padrão: ./backups)
# Agende no cron do servidor, ex.: 0 3 * * * /opt/radio-web/scripts/backup.sh
set -euo pipefail
cd "$(dirname "$0")/../tmg-radio-api"
DEST="${1:-$PWD/../backups}"
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$DEST"
# shellcheck disable=SC1091
[ -f .env ] && set -a && . ./.env && set +a

echo "==> Dump do banco"
docker compose exec -T postgres pg_dump -U "${DB_USER:?DB_USER não definido}" -d tmg_radio \
  | gzip > "$DEST/db-$STAMP.sql.gz"

echo "==> Uploads de podcast"
docker run --rm -v tmg-radio-api_podcast_uploads:/data:ro -v "$DEST":/backup alpine \
  tar czf "/backup/podcasts-$STAMP.tar.gz" -C /data . 2>/dev/null || \
docker run --rm -v "$(docker volume ls -q | grep podcast_uploads | head -1)":/data:ro -v "$DEST":/backup alpine \
  tar czf "/backup/podcasts-$STAMP.tar.gz" -C /data .

echo "==> Dados do AzuraCast (config + mídia)"
AZ_VOL="$(docker volume ls -q | grep azuracast_data | head -1)"
docker run --rm -v "$AZ_VOL":/data:ro -v "$DEST":/backup alpine \
  tar czf "/backup/azuracast-$STAMP.tar.gz" -C /data .

echo "==> Retenção: removendo backups com mais de 14 dias"
find "$DEST" -name '*.tar.gz' -mtime +14 -delete
find "$DEST" -name '*.sql.gz' -mtime +14 -delete
echo "✅ Backup concluído em $DEST ($STAMP)"
