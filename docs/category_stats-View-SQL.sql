-- Supabase SQL Editor에서 실행하세요.
-- category_stats View는 카테고리별 전체/완료/남은 할 일 개수와 평균 달성속도를 묶어줍니다.
-- 평균 달성속도는 completed_at - target_date의 평균 일수입니다.

drop view if exists public.category_stats;

create view public.category_stats
with (security_invoker = true)
as
select
  c.id as category_id,
  c.name as category_name,
  count(t.id)::integer as total_count,
  count(t.id) filter (where t.checked = true)::integer as completed_count,
  count(t.id) filter (where t.checked = false)::integer as remaining_count,
  round(
    avg((t.completed_at - t.target_date)::numeric)
      filter (
        where t.checked = true
          and t.completed_at is not null
          and t.target_date is not null
      ),
    1
  ) as average_completion_speed
from public.categories c
left join public.todos t
  on t.category_id = c.id
group by c.id, c.name;

grant select on public.category_stats to anon;
grant select on public.category_stats to authenticated;

-- View는 일반 테이블처럼 조회할 수 있습니다.
select *
from public.category_stats
order by category_id;
