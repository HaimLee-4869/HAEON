begin;

do $$
declare
  target_table text;
begin
  foreach target_table in array array[
    'device_locations',
    'risk_scores',
    'alerts',
    'devices'
  ]
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = target_table
    ) then
      execute format(
        'alter publication supabase_realtime add table %I.%I',
        'public',
        target_table
      );
    end if;
  end loop;
end;
$$;

commit;
