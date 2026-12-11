create or replace function public.get_lifetime_stamps(p_id uuid)
returns table(total_stamps bigint)
language sql
stable
security definer
set search_path = ''
as $function$
  select count(*)::bigint
  from public.transactions as t
  where t.member_id = p_id
    and t.action <> 'redeem';
$function$;

revoke all on function public.get_lifetime_stamps(uuid) from public;
grant execute on function public.get_lifetime_stamps(uuid) to anon, authenticated;

notify pgrst, 'reload schema';
