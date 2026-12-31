-- Class tests for the grade 4 trainer. Run once in the Supabase SQL editor.
-- The tables are closed to everybody: the site works only through the functions below.
-- No names are stored, only the number of a pupil in the class list.

create table public.nmpp_test (
  id uuid primary key default gen_random_uuid(),
  teacher uuid not null references auth.users (id) on delete cascade,
  code text not null unique,
  label text not null check (char_length(label) between 1 and 40),
  subject text not null check (subject in ('math', 'lit')),
  mode text not null check (mode in ('exam', 'train', 'hint')),
  variant int not null check (variant between 0 and 99),
  seed int not null,
  size int not null check (size between 1 and 40),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create index on public.nmpp_test (teacher, created_at desc);

create table public.nmpp_seat (
  test uuid not null references public.nmpp_test (id) on delete cascade,
  seat int not null,
  token bytea not null, -- hash of a secret kept in the pupil's browser
  joined_at timestamptz not null default now(),
  seen_at timestamptz not null default now(),
  done int not null default 0,
  result jsonb,
  sent_at timestamptz,
  primary key (test, seat)
);

alter table public.nmpp_test enable row level security;
alter table public.nmpp_seat enable row level security;
revoke all on public.nmpp_test, public.nmpp_seat from public, anon, authenticated;

create function public.nmpp_hash(p_token uuid) returns bytea
language sql immutable set search_path = '' as $$ select sha256(uuid_send(p_token)) $$;

-- Results are kept for 90 days.
create function public.nmpp_purge() returns void
language sql security definer set search_path = '' as $$
  delete from public.nmpp_test where created_at < now() - interval '90 days'
$$;

/* ---------- pupil: no account, only the code ---------- */

-- An open test by its code; a code works for 12 hours.
create function public.nmpp_open(p_code text) returns public.nmpp_test
language plpgsql stable security definer set search_path = '' as $$
declare t public.nmpp_test;
begin
  select * into t from public.nmpp_test
    where code = upper(p_code) and closed_at is null and created_at > now() - interval '12 hours';
  if not found then raise exception 'no_test'; end if;
  return t;
end $$;

create function public.nmpp_peek(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare t public.nmpp_test := public.nmpp_open(p_code);
begin
  return jsonb_build_object('subject', t.subject, 'mode', t.mode, 'variant', t.variant, 'size', t.size,
    'taken', (select coalesce(jsonb_agg(seat order by seat), '[]') from public.nmpp_seat where test = t.id));
end $$;

create function public.nmpp_join(p_code text, p_seat int, p_token uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare t public.nmpp_test := public.nmpp_open(p_code);
begin
  if p_token is null or p_seat is null or p_seat not between 1 and t.size then raise exception 'bad_seat'; end if;
  insert into public.nmpp_seat (test, seat, token) values (t.id, p_seat, public.nmpp_hash(p_token)) on conflict do nothing;
  if not exists (select from public.nmpp_seat where test = t.id and seat = p_seat and token = public.nmpp_hash(p_token) and result is null) then
    raise exception 'seat_taken';
  end if;
  return jsonb_build_object('test', t.id, 'subject', t.subject, 'mode', t.mode, 'variant', t.variant, 'seed', t.seed);
end $$;

create function public.nmpp_progress(p_test uuid, p_seat int, p_token uuid, p_done int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.nmpp_seat set seen_at = now(), done = least(greatest(coalesce(p_done, 0), 0), 100)
    where test = p_test and seat = p_seat and token = public.nmpp_hash(p_token) and result is null;
end $$;

-- The first result stays; sending it again is harmless, so the browser may retry.
-- A closed test still takes results: the network may have been down.
create function public.nmpp_submit(p_test uuid, p_seat int, p_token uuid, p_result jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_result is null or jsonb_typeof(p_result) <> 'object' or jsonb_typeof(p_result -> 'items') is distinct from 'array'
     or octet_length(p_result::text) > 40000 then raise exception 'bad_result'; end if;
  update public.nmpp_seat set result = p_result, sent_at = now(), seen_at = now()
    where test = p_test and seat = p_seat and token = public.nmpp_hash(p_token) and result is null;
  if not found and not exists (select from public.nmpp_seat where test = p_test and seat = p_seat and token = public.nmpp_hash(p_token)) then
    raise exception 'no_seat';
  end if;
end $$;

/* ---------- teacher: signed in, own tests only ---------- */

create function public.nmpp_own(p_test uuid) returns public.nmpp_test
language plpgsql stable security definer set search_path = '' as $$
declare t public.nmpp_test;
begin
  select * into t from public.nmpp_test where id = p_test and teacher = auth.uid();
  if not found then raise exception 'no_test'; end if;
  return t;
end $$;

create function public.nmpp_create(p_label text, p_subject text, p_mode text, p_variant int, p_size int) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  abc constant text := 'BCDFGHJKLMNPRSTV'; -- letters only: the digit row of a Lithuanian keyboard types ą č ę
  b bytea; c text; new_id uuid;
begin
  if auth.uid() is null then raise exception 'no_user'; end if;
  perform public.nmpp_purge();
  loop
    b := uuid_send(gen_random_uuid());
    select string_agg(substr(abc, get_byte(b, i) % 16 + 1, 1), '') into c from generate_series(0, 5) i;
    insert into public.nmpp_test (teacher, code, label, subject, mode, variant, seed, size)
      values (auth.uid(), c, trim(p_label), p_subject, p_mode, p_variant,
        case when p_variant > 0 then p_variant else 1000 + floor(random() * 90000)::int end, p_size)
      on conflict (code) do nothing returning id into new_id;
    exit when new_id is not null;
  end loop;
  return new_id;
end $$;

create function public.nmpp_tests() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]') from (
    select t.id, t.code, t.label, t.subject, t.mode, t.variant, t.size, t.created_at, t.closed_at,
      (select count(*) from public.nmpp_seat s where s.test = t.id) as joined,
      (select count(*) from public.nmpp_seat s where s.test = t.id and s.result is not null) as sent
    from public.nmpp_test t where t.teacher = auth.uid()) x
$$;

-- p_have: seats whose result the page already holds, so that it is not sent again every few seconds.
create function public.nmpp_watch(p_test uuid, p_have int[]) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare t public.nmpp_test := public.nmpp_own(p_test);
begin
  return to_jsonb(t) - 'teacher' || jsonb_build_object(
    'open', t.closed_at is null and t.created_at > now() - interval '12 hours',
    'seats', (select coalesce(jsonb_agg(jsonb_build_object('seat', s.seat, 'done', s.done, 'joined_at', s.joined_at, 'sent_at', s.sent_at,
        'quiet', floor(extract(epoch from now() - s.seen_at)),
        'result', case when s.seat = any (p_have) then null else s.result end) order by s.seat), '[]')
      from public.nmpp_seat s where s.test = t.id));
end $$;

create function public.nmpp_close(p_test uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.nmpp_own(p_test);
  update public.nmpp_test set closed_at = now() where id = p_test and closed_at is null;
end $$;

-- For a pupil who has to start again on another computer.
create function public.nmpp_free(p_test uuid, p_seat int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.nmpp_own(p_test);
  delete from public.nmpp_seat where test = p_test and seat = p_seat;
end $$;

create function public.nmpp_delete(p_test uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.nmpp_own(p_test);
  delete from public.nmpp_test where id = p_test;
end $$;

/* ---------- who may call what ---------- */
-- New functions are open to everybody by default, so close them all first.
revoke all on function
  public.nmpp_hash(uuid), public.nmpp_purge(), public.nmpp_open(text), public.nmpp_own(uuid),
  public.nmpp_peek(text), public.nmpp_join(text, int, uuid), public.nmpp_progress(uuid, int, uuid, int), public.nmpp_submit(uuid, int, uuid, jsonb),
  public.nmpp_create(text, text, text, int, int), public.nmpp_tests(), public.nmpp_watch(uuid, int[]),
  public.nmpp_close(uuid), public.nmpp_free(uuid, int), public.nmpp_delete(uuid)
  from public, anon, authenticated;
grant execute on function
  public.nmpp_peek(text), public.nmpp_join(text, int, uuid), public.nmpp_progress(uuid, int, uuid, int), public.nmpp_submit(uuid, int, uuid, jsonb)
  to anon, authenticated;
grant execute on function
  public.nmpp_create(text, text, text, int, int), public.nmpp_tests(), public.nmpp_watch(uuid, int[]),
  public.nmpp_close(uuid), public.nmpp_free(uuid, int), public.nmpp_delete(uuid)
  to authenticated;
