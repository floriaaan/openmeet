-- L'adresse d'un groupe ou d'un événement est toujours calculée par la base : personne n'a à la fournir.
alter table public.groups alter column slug set default '';
alter table public.events alter column slug set default '';

-- « invite » devient aussi une page du site (/group/invite/…).
create or replace function private.make_slug(label text, is_private boolean, target regclass) returns text
language plpgsql security definer set search_path = '' as $$
declare
  base text;
  candidate text;
  taken boolean;
begin
  if is_private then return encode(extensions.gen_random_bytes(16), 'hex'); end if;
  base := btrim(left(btrim(regexp_replace(lower(extensions.unaccent('extensions.unaccent'::regdictionary, label)), '[^a-z0-9]+', '-', 'g'), '-'), 60), '-');
  candidate := base;
  loop
    if candidate <> '' and candidate not in ('all', 'create', 'settings', 'invite') then
      execute format('select exists (select 1 from %s where slug = $1)', target) into taken using candidate;
      if not taken then return candidate; end if;
    end if;
    candidate := btrim(base || '-' || encode(extensions.gen_random_bytes(3), 'hex'), '-');
  end loop;
end $$;
