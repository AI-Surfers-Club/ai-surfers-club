-- 필터 순서: 관리자가 홈 필터 칩 순서를 정한다. 작은 값이 앞.
alter table public.filters add column position int not null default 0;

-- 기존 필터는 만든 순서대로 번호를 매긴다. 같은 시각에 만든 시작 필터는 0001 의 나열 순서를 따른다.
with ordered as (
  select id, row_number() over (
    order by created_at,
      array_position(array['ChatGPT', 'Claude', 'Gemini', '업무자동화', '데이터분석', '콘텐츠제작', '사내툴'], name) nulls last,
      name
  ) - 1 as pos
  from public.filters
)
update public.filters f set position = o.pos from ordered o where f.id = o.id;

create index filters_position_idx on public.filters (position);
