
create policy "Users can update their documents"
on public.documents for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create extension if not exists vector with schema extensions;

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  filename text not null,
  status text not null default 'processing'
    check (status in ('processing', 'ready', 'failed')),
  created_at timestamptz not null default now()
);

create table public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null
    references public.documents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  page_number integer not null,
  chunk_index integer not null,
  embedding extensions.vector(384) not null,
  created_at timestamptz not null default now()
);

create index document_chunks_document_idx
  on public.document_chunks(document_id);

create index document_chunks_user_idx
  on public.document_chunks(user_id);

alter table public.documents enable row level security;
alter table public.document_chunks enable row level security;

create policy "Users can view their documents"
on public.documents for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their documents"
on public.documents for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can delete their documents"
on public.documents for delete
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can view their chunks"
on public.document_chunks for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can insert their chunks"
on public.document_chunks for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.documents d
    where d.id = document_id
      and d.user_id = (select auth.uid())
  )
);

create or replace function public.match_document_chunks(
  query_embedding extensions.vector(384),
  p_document_id uuid,
  match_count integer default 5
)
returns table (
  id uuid,
  content text,
  page_number integer,
  similarity float
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    c.id,
    c.content,
    c.page_number,
    (1 - (c.embedding operator(extensions.<=>) query_embedding))::float
      as similarity
  from public.document_chunks c
  where c.document_id = p_document_id
    and c.user_id = (select auth.uid())
  order by c.embedding operator(extensions.<=>) query_embedding
  limit least(greatest(match_count, 1), 10);
$$;

grant execute on function public.match_document_chunks(
  extensions.vector, uuid, integer
) to authenticated;
