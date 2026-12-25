#!/bin/sh
# Sauvegarde tout le site dans un dossier : comptes et contenus, images et documents, réglages (.env).
# Usage, depuis le dossier du projet : sh scripts/backup.sh /chemin/du/dossier
set -eu
target=${1:?Indique le dossier où ranger la sauvegarde}
umask 077
mkdir -p "$target"
docker compose exec -T db pg_dump -U supabase_admin -h localhost --create postgres > "$target/database.sql"
# Le service de stockage range le type des fichiers dans leurs attributs : il faut un « tar » GNU, présent dans l'image de realtime.
docker run --rm -u 0 --volumes-from "$(docker compose ps -q storage)" --entrypoint tar "$(docker compose config --images realtime | grep realtime)" \
  --xattrs --xattrs-include='user.*' -C /var/lib/storage -cf - . > "$target/files.tar"
cp .env "$target/env"
tail -n 5 "$target/database.sql" | grep -q "database dump complete"
echo "Sauvegarde terminée dans $target. Elle contient des données privées et des clés : garde-la en lieu sûr."
