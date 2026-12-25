#!/bin/sh
# Applique une seule fois chaque fichier de supabase/migrations, dans l'ordre.
set -eu
run() { psql -v ON_ERROR_STOP=1 -qAt "$@"; }
run -c "create schema if not exists migrations; create table if not exists migrations.applied (name text primary key, applied_at timestamptz not null default now());"
for file in /migrations/*.sql; do
  name=$(basename "$file")
  if [ -z "$(run -c "select 1 from migrations.applied where name = '$name'")" ]; then
    echo "migration $name"
    run --single-transaction -f "$file" -c "insert into migrations.applied (name) values ('$name')" > /dev/null
  fi
done
# Premier admin seulement : ensuite, les admins se gèrent dans le site, et un retrait reste un retrait.
if [ -n "${ADMIN_EMAIL:-}" ]; then
  run -v email="$ADMIN_EMAIL" <<'SQL'
insert into public.app_admins (user_id) select id from auth.users where lower(email) = lower(:'email')
  and email_confirmed_at is not null and not exists (select 1 from public.app_admins) on conflict do nothing;
SQL
fi
echo "base à jour"
