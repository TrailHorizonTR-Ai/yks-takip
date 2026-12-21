-- YKS Takip — Supabase veritabanı şeması
-- Supabase panelinde: SQL Editor → New query → bu dosyanın tamamını yapıştır → Run.
-- Dosya tekrar çalıştırılabilir (var olan nesneler güncellenir).

-- ============ TABLOLAR ============

create table if not exists public.families (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  coach_id    uuid not null references auth.users(id) on delete cascade,
  invite_code text not null unique default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)),
  created_at  timestamptz not null default now()
);

create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  full_name  text not null default '',
  role       text not null default 'student' check (role in ('student', 'parent', 'coach')),
  family_id  uuid references public.families(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id         uuid primary key default gen_random_uuid(),
  family_id  uuid not null references public.families(id) on delete cascade,
  week_start date not null,
  due_date   date,            -- görevin günü (boşsa haftalık görev)
  subject    text not null default 'Genel',
  title      text not null,
  sort       integer not null default 1000,
  done       boolean not null default false,
  done_at    timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists tasks_family_week on public.tasks (family_id, week_start);
alter table public.tasks add column if not exists due_date date;  -- eski kurulumlar için
create index if not exists tasks_family_due on public.tasks (family_id, due_date);

create table if not exists public.study_sessions (
  id         uuid primary key default gen_random_uuid(),
  family_id  uuid not null references public.families(id) on delete cascade,
  student_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  log_date   date not null,
  subject    text not null,
  start_time time not null,
  end_time   time,
  questions  integer not null default 0 check (questions >= 0),
  topic      text,                                  -- çalışılan konu
  correct    integer check (correct >= 0),          -- doğru
  wrong      integer check (wrong >= 0),            -- yanlış
  blank      integer check (blank >= 0),            -- boş
  note       text,
  created_at timestamptz not null default now()
);
create index if not exists sessions_family_date on public.study_sessions (family_id, log_date);
alter table public.study_sessions add column if not exists topic text;      -- eski kurulumlar için
alter table public.study_sessions add column if not exists correct integer;
alter table public.study_sessions add column if not exists wrong integer;
alter table public.study_sessions add column if not exists blank integer;

create table if not exists public.exams (
  id         uuid primary key default gen_random_uuid(),
  family_id  uuid not null references public.families(id) on delete cascade,
  student_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  exam_date  date not null,
  kind       text not null check (kind in ('TYT', 'AYT')),
  name       text,
  results    jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists exams_family_date on public.exams (family_id, exam_date);

-- ============ YARDIMCI FONKSİYONLAR ============
-- security definer: RLS kurallarının birbirini döngüye sokmaması için.

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_family_coach(fid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.families where id = fid and coach_id = auth.uid());
$$;

create or replace function public.is_family_member(fid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and family_id = fid)
      or exists (select 1 from public.families where id = fid and coach_id = auth.uid());
$$;

create or replace function public.is_family_student(fid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and family_id = fid and role = 'student');
$$;

-- Yeni kayıt olan herkese otomatik profil
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when new.raw_user_meta_data ->> 'role' in ('student', 'parent', 'coach')
         then new.raw_user_meta_data ->> 'role' else 'student' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Öğrenci veya veli, koçun verdiği kodla aileye katılır
create or replace function public.join_family(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_family uuid;
  v_role   text;
begin
  select role into v_role from public.profiles where id = auth.uid();
  if v_role is null then raise exception 'Profil bulunamadı'; end if;
  if v_role not in ('student', 'parent') then
    raise exception 'Yalnızca öğrenci ve veli hesapları aileye katılabilir';
  end if;

  select id into v_family from public.families where invite_code = upper(trim(p_code));
  if v_family is null then raise exception 'Bu kodla bir aile bulunamadı'; end if;

  if v_role = 'student' and exists (
    select 1 from public.profiles
    where family_id = v_family and role = 'student' and id <> auth.uid()
  ) then
    raise exception 'Bu ailede zaten bir öğrenci hesabı var';
  end if;

  update public.profiles set family_id = v_family where id = auth.uid();
  return v_family;
end;
$$;

-- Öğrenci görevini tamamlandı / tamamlanmadı olarak işaretler (başka alanı değiştiremez)
create or replace function public.set_task_done(p_task uuid, p_done boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_family uuid;
begin
  select family_id into v_family from public.tasks where id = p_task;
  if v_family is null then raise exception 'Görev bulunamadı'; end if;
  if not (public.is_family_student(v_family) or public.is_family_coach(v_family)) then
    raise exception 'Bu görevi değiştirme yetkin yok';
  end if;
  update public.tasks
     set done = p_done, done_at = case when p_done then now() else null end
   where id = p_task;
end;
$$;

-- Giriş yapmamış kişiler hiçbir fonksiyonu çağıramaz
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.my_role() from public, anon;
revoke all on function public.is_family_coach(uuid) from public, anon;
revoke all on function public.is_family_member(uuid) from public, anon;
revoke all on function public.is_family_student(uuid) from public, anon;
revoke all on function public.join_family(text) from public, anon;
revoke all on function public.set_task_done(uuid, boolean) from public, anon;
grant execute on function public.my_role() to authenticated;
grant execute on function public.is_family_coach(uuid) to authenticated;
grant execute on function public.is_family_member(uuid) to authenticated;
grant execute on function public.is_family_student(uuid) to authenticated;
grant execute on function public.join_family(text) to authenticated;
grant execute on function public.set_task_done(uuid, boolean) to authenticated;

-- ============ ERİŞİM KURALLARI (RLS) ============

alter table public.families       enable row level security;
alter table public.profiles       enable row level security;
alter table public.tasks          enable row level security;
alter table public.study_sessions enable row level security;
alter table public.exams          enable row level security;

-- Aileler: üyeler görür, yalnızca koç oluşturur ve değiştirir
drop policy if exists families_select on public.families;
drop policy if exists families_insert on public.families;
drop policy if exists families_update on public.families;
drop policy if exists families_delete on public.families;
create policy families_select on public.families for select to authenticated
  using (coach_id = auth.uid() or public.is_family_member(id));
create policy families_insert on public.families for insert to authenticated
  with check (coach_id = auth.uid() and public.my_role() = 'coach');
create policy families_update on public.families for update to authenticated
  using (coach_id = auth.uid()) with check (coach_id = auth.uid());
create policy families_delete on public.families for delete to authenticated
  using (coach_id = auth.uid());

-- Profiller: herkes kendini ve aynı ailedekileri görür; yalnızca kendi adını değiştirir
drop policy if exists profiles_select on public.profiles;
drop policy if exists profiles_update on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or (family_id is not null and public.is_family_member(family_id)));
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated, anon;
grant update (full_name) on public.profiles to authenticated;

-- Görevler: aile görür; koç ekler/düzenler/siler; öğrenci set_task_done ile işaretler
drop policy if exists tasks_select on public.tasks;
drop policy if exists tasks_insert on public.tasks;
drop policy if exists tasks_update on public.tasks;
drop policy if exists tasks_delete on public.tasks;
create policy tasks_select on public.tasks for select to authenticated
  using (public.is_family_member(family_id));
create policy tasks_insert on public.tasks for insert to authenticated
  with check (public.is_family_coach(family_id));
create policy tasks_update on public.tasks for update to authenticated
  using (public.is_family_coach(family_id)) with check (public.is_family_coach(family_id));
create policy tasks_delete on public.tasks for delete to authenticated
  using (public.is_family_coach(family_id));

-- Çalışma kayıtları: aile görür; yalnızca öğrenci kendi kaydını yazar
drop policy if exists sessions_select on public.study_sessions;
drop policy if exists sessions_insert on public.study_sessions;
drop policy if exists sessions_update on public.study_sessions;
drop policy if exists sessions_delete on public.study_sessions;
create policy sessions_select on public.study_sessions for select to authenticated
  using (public.is_family_member(family_id));
create policy sessions_insert on public.study_sessions for insert to authenticated
  with check (student_id = auth.uid() and public.is_family_student(family_id));
create policy sessions_update on public.study_sessions for update to authenticated
  using (student_id = auth.uid()) with check (student_id = auth.uid() and public.is_family_student(family_id));
create policy sessions_delete on public.study_sessions for delete to authenticated
  using (student_id = auth.uid());

-- Denemeler: aile görür; yalnızca öğrenci kendi denemesini yazar
drop policy if exists exams_select on public.exams;
drop policy if exists exams_insert on public.exams;
drop policy if exists exams_update on public.exams;
drop policy if exists exams_delete on public.exams;
create policy exams_select on public.exams for select to authenticated
  using (public.is_family_member(family_id));
create policy exams_insert on public.exams for insert to authenticated
  with check (student_id = auth.uid() and public.is_family_student(family_id));
create policy exams_update on public.exams for update to authenticated
  using (student_id = auth.uid()) with check (student_id = auth.uid() and public.is_family_student(family_id));
create policy exams_delete on public.exams for delete to authenticated
  using (student_id = auth.uid());

-- ============ SORU HEDEFİ VE OTOMATİK TAMAMLAMA ============
alter table public.tasks add column if not exists target_questions integer check (target_questions > 0);
alter table public.tasks add column if not exists solved_questions integer not null default 0;
alter table public.tasks add column if not exists auto_done boolean not null default false;
alter table public.study_sessions add column if not exists task_id uuid references public.tasks(id) on delete set null;
create index if not exists sessions_task on public.study_sessions (task_id);
alter table public.exams add column if not exists duration_min integer check (duration_min >= 0);

create or replace function public.sync_task_progress() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  tid uuid; fam uuid; total int;
begin
  if tg_op in ('INSERT', 'UPDATE') and new.task_id is not null then
    select family_id into fam from public.tasks where id = new.task_id;
    if fam is distinct from new.family_id then raise exception 'Görev bu aileye ait değil'; end if;
  end if;
  for tid in
    select distinct x from unnest(array[
      case when tg_op <> 'INSERT' then old.task_id end,
      case when tg_op <> 'DELETE' then new.task_id end]) x where x is not null
  loop
    select coalesce(sum(questions), 0) into total from public.study_sessions where task_id = tid;
    update public.tasks t set
      solved_questions = total,
      done      = case when t.target_questions is not null and total >= t.target_questions then true
                       when t.auto_done then false else t.done end,
      done_at   = case when t.target_questions is not null and total >= t.target_questions then coalesce(t.done_at, now())
                       when t.auto_done then null else t.done_at end,
      auto_done = case when t.target_questions is not null and total >= t.target_questions then (t.auto_done or not t.done)
                       else false end
    where t.id = tid;
  end loop;
  return null;
end;
$$;
drop trigger if exists sessions_sync_task on public.study_sessions;
create trigger sessions_sync_task after insert or update of task_id, questions or delete on public.study_sessions
  for each row execute function public.sync_task_progress();

create or replace function public.task_target_check() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.target_questions is not null and new.solved_questions >= new.target_questions and not new.done then
    new.done := true; new.done_at := now(); new.auto_done := true;
  end if;
  return new;
end;
$$;
drop trigger if exists tasks_target_check on public.tasks;
create trigger tasks_target_check before update of target_questions on public.tasks
  for each row execute function public.task_target_check();

create or replace function public.set_task_done(p_task uuid, p_done boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_family uuid;
begin
  select family_id into v_family from public.tasks where id = p_task;
  if v_family is null then raise exception 'Görev bulunamadı'; end if;
  if not (public.is_family_student(v_family) or public.is_family_coach(v_family)) then
    raise exception 'Bu görevi değiştirme yetkin yok';
  end if;
  update public.tasks
     set done = p_done, done_at = case when p_done then now() else null end, auto_done = false
   where id = p_task;
end;
$$;
revoke all on function public.sync_task_progress() from public, anon, authenticated;
revoke all on function public.task_target_check() from public, anon, authenticated;
revoke all on function public.set_task_done(uuid, boolean) from public, anon;
grant execute on function public.set_task_done(uuid, boolean) to authenticated;

-- ============ BİRİM (SORU / SAYFA) ============
alter table public.tasks add column if not exists unit text not null default 'soru' check (unit in ('soru', 'sayfa'));
alter table public.study_sessions add column if not exists pages integer check (pages >= 0);

create or replace function public.sync_task_progress() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  tid uuid; fam uuid; total int; u text;
begin
  if tg_op in ('INSERT', 'UPDATE') and new.task_id is not null then
    select family_id into fam from public.tasks where id = new.task_id;
    if fam is distinct from new.family_id then raise exception 'Görev bu aileye ait değil'; end if;
  end if;
  for tid in
    select distinct x from unnest(array[
      case when tg_op <> 'INSERT' then old.task_id end,
      case when tg_op <> 'DELETE' then new.task_id end]) x where x is not null
  loop
    select unit into u from public.tasks where id = tid;
    select coalesce(sum(case when u = 'sayfa' then pages else questions end), 0) into total
      from public.study_sessions where task_id = tid;
    update public.tasks t set
      solved_questions = total,
      done      = case when t.target_questions is not null and total >= t.target_questions then true
                       when t.auto_done then false else t.done end,
      done_at   = case when t.target_questions is not null and total >= t.target_questions then coalesce(t.done_at, now())
                       when t.auto_done then null else t.done_at end,
      auto_done = case when t.target_questions is not null and total >= t.target_questions then (t.auto_done or not t.done)
                       else false end
    where t.id = tid;
  end loop;
  return null;
end;
$$;
drop trigger if exists sessions_sync_task on public.study_sessions;
create trigger sessions_sync_task after insert or update of task_id, questions, pages or delete on public.study_sessions
  for each row execute function public.sync_task_progress();
revoke all on function public.sync_task_progress() from public, anon, authenticated;

-- ============ KOÇ NOTU VE GÖREV TAŞIMA ============
create table if not exists public.coach_notes (
  id         uuid primary key default gen_random_uuid(),
  family_id  uuid not null references public.families(id) on delete cascade,
  week_start date not null,
  body       text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (family_id, week_start)
);
alter table public.coach_notes enable row level security;
drop policy if exists notes_select on public.coach_notes;
drop policy if exists notes_insert on public.coach_notes;
drop policy if exists notes_update on public.coach_notes;
drop policy if exists notes_delete on public.coach_notes;
create policy notes_select on public.coach_notes for select to authenticated using (public.is_family_member(family_id));
create policy notes_insert on public.coach_notes for insert to authenticated with check (public.is_family_coach(family_id));
create policy notes_update on public.coach_notes for update to authenticated using (public.is_family_coach(family_id)) with check (public.is_family_coach(family_id));
create policy notes_delete on public.coach_notes for delete to authenticated using (public.is_family_coach(family_id));

create or replace function public.move_task(p_task uuid, p_date date) returns void
language plpgsql security definer set search_path = public as $$
declare v_family uuid;
begin
  select family_id into v_family from public.tasks where id = p_task;
  if v_family is null then raise exception 'Görev bulunamadı'; end if;
  if not (public.is_family_student(v_family) or public.is_family_coach(v_family)) then
    raise exception 'Bu görevi taşıma yetkin yok';
  end if;
  if p_date is null then raise exception 'Tarih gerekli'; end if;
  update public.tasks
     set due_date = p_date,
         week_start = (p_date - ((extract(isodow from p_date)::int) - 1))
   where id = p_task;
end;
$$;
revoke all on function public.move_task(uuid, date) from public, anon;
grant execute on function public.move_task(uuid, date) to authenticated;
