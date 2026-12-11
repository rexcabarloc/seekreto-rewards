create or replace function public.enforce_member_stamp_cooldown()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.action = 'redeem' then
    return new;
  end if;

  perform 1
  from public.members
  where id = new.member_id
  for update;

  if exists (
    select 1
    from public.transactions as t
    where t.member_id = new.member_id
      and t.action <> 'redeem'
      and t.created_at > pg_catalog.clock_timestamp() - interval '10 minutes'
  ) then
    raise exception using
      errcode = 'P0001',
      message = 'stamp_cooldown',
      detail = 'Members can receive one stamp every 10 minutes.';
  end if;

  return new;
end;
$function$;

drop trigger if exists transactions_member_stamp_cooldown on public.transactions;
create trigger transactions_member_stamp_cooldown
before insert on public.transactions
for each row
execute function public.enforce_member_stamp_cooldown();
