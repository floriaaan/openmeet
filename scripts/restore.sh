#!/bin/sh
# Remet une sauvegarde faite par scripts/backup.sh. EFFACE les données actuelles du site.
# Nouveau serveur : copier d'abord le fichier « env » de la sauvegarde en .env, puis « docker compose up -d --build ».
# Usage, depuis le dossier du projet : sh scripts/restore.sh /chemin/du/dossier
set -eu
source=${1:?Indique le dossier de la sauvegarde}
[ -s "$source/database.sql" ] && [ -s "$source/files.tar" ]
tail -n 5 "$source/database.sql" | grep -q "database dump complete" || { echo "Sauvegarde incomplète, rien n'a été touché."; exit 1; }
if [ "${2:-}" != "--yes" ]; then
  printf "Les données actuelles du site vont être effacées et remplacées. Écris « oui » pour continuer : "
  read -r answer
  [ "$answer" = "oui" ] || exit 1
fi
storage=$(docker compose ps -aq storage)
curl_search='curl -s -o /dev/null -X DELETE -H "Authorization: Bearer $MEILI_MASTER_KEY" http://127.0.0.1:7700/indexes/'
# Moteur de recherche vidé : le site le remplit de nouveau à son démarrage.
docker compose stop app
docker compose exec -T meilisearch sh -c "${curl_search}groups; ${curl_search}events"
docker compose stop gateway auth rest realtime storage
sql() { docker compose exec -T db psql -v ON_ERROR_STOP=1 -q -U supabase_admin -h localhost "$@"; }
sql -d template1 -c "drop database if exists postgres with (force)"
sql -d template1 < "$source/database.sql" > /dev/null
docker run --rm -i -u 0 --volumes-from "$storage" --entrypoint sh "$(docker compose config --images realtime | grep realtime)" -c \
  "find /var/lib/storage -mindepth 1 -delete && tar --xattrs --xattrs-include='user.*' -C /var/lib/storage -xf -" < "$source/files.tar"
docker compose up -d
echo "Restauration terminée."
