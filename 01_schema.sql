-- Painel de Gestão de Marketing Kepha — estrutura do banco no Supabase
-- Rode este arquivo inteiro no SQL Editor do Supabase (uma vez).
-- Acesso escolhido: qualquer pessoa com o link vê e edita (sem login).

-- 1. Tabelas (cada registro guarda seus campos num JSON "data")
create table if not exists public.atividades (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);
create table if not exists public.instagram (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);
create table if not exists public.igmes (
  id text primary key,            -- mês no formato 2027-01
  data jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);

create or replace function public.toca_atualizado_em() returns trigger
language plpgsql as $$ begin new.atualizado_em := now(); return new; end $$;

do $$ declare t text; begin
  foreach t in array array['atividades','instagram','igmes'] loop
    execute format('drop trigger if exists trg_%1$s_upd on public.%1$s', t);
    execute format('create trigger trg_%1$s_upd before update on public.%1$s for each row execute function public.toca_atualizado_em()', t);
  end loop;
end $$;

-- 2. Permissões: acesso aberto (anon) para ler e escrever
alter table public.atividades enable row level security;
alter table public.instagram  enable row level security;
alter table public.igmes      enable row level security;

do $$ declare t text; begin
  foreach t in array array['atividades','instagram','igmes'] loop
    execute format('drop policy if exists "acesso aberto" on public.%I', t);
    execute format('create policy "acesso aberto" on public.%I for all to anon, authenticated using (true) with check (true)', t);
  end loop;
end $$;

grant select, insert, update, delete on public.atividades, public.instagram, public.igmes to anon, authenticated;

-- 3. Tempo real (todos que estão com o painel aberto veem as mudanças)
do $$ declare t text; begin
  foreach t in array array['atividades','instagram','igmes'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- 4. Armazenamento dos arquivos anexados (qualquer formato)
insert into storage.buckets (id, name, public)
values ('arquivos', 'arquivos', true)
on conflict (id) do update set public = true;

drop policy if exists "arquivos leitura" on storage.objects;
drop policy if exists "arquivos envio" on storage.objects;
drop policy if exists "arquivos exclusao" on storage.objects;
create policy "arquivos leitura"  on storage.objects for select to anon, authenticated using (bucket_id = 'arquivos');
create policy "arquivos envio"    on storage.objects for insert to anon, authenticated with check (bucket_id = 'arquivos');
create policy "arquivos exclusao" on storage.objects for delete to anon, authenticated using (bucket_id = 'arquivos');
