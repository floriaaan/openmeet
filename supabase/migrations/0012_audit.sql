-- Seules les vraies modifications laissent une trace, pas la mise à jour automatique des compteurs.
drop trigger audit_group on public.groups;
drop trigger audit_event on public.events;
create trigger audit_group before delete or update of name, description, category_id, tags, location_label, latitude, longitude, is_private
  on public.groups for each row execute function private.audit_moderation();
create trigger audit_event before delete or update of name, description, category_id, starts_at, ends_at, time_zone, location_label, latitude, longitude, external_url, is_private
  on public.events for each row execute function private.audit_moderation();
