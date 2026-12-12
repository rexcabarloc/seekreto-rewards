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

create or replace function public.get_member_stamp_rank(p_id uuid)
returns table(member_rank bigint, total_members bigint)
language sql
stable
security definer
set search_path = ''
as $function$
  with member_totals as (
    select m.id as member_id, count(t.member_id)::bigint as lifetime_stamps
    from public.members as m
    left join public.transactions as t
      on t.member_id = m.id
      and t.action <> 'redeem'
    group by m.id
  ),
  ranked_members as (
    select
      member_id,
      rank() over (order by lifetime_stamps desc) as member_rank,
      count(*) over () as total_members
    from member_totals
  )
  select r.member_rank, r.total_members
  from ranked_members as r
  where r.member_id = p_id;
$function$;

revoke all on function public.get_member_stamp_rank(uuid) from public;
grant execute on function public.get_member_stamp_rank(uuid) to anon, authenticated;

notify pgrst, 'reload schema';
