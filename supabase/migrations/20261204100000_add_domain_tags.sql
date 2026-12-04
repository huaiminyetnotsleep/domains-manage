-- 为域名增加标签字段，存储逗号分隔的规范化标签文本（如：主力,出海,待出售）
alter table public.domains
  add column if not exists tags text not null default '';
