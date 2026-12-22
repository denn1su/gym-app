-- EISEN: Konten, Freunde, geteilte Pläne.
--
-- Grundregel: Die Tabellen liegen im Schema "eisen", das die öffentliche API nicht
-- ausliefert, und niemand hat Rechte darauf. Der einzige Weg zu den Daten sind die
-- Funktionen unten. Jede prüft selbst, wer fragt (eisen.me()).
-- Trainingsverlauf und Körpergewicht werden bewusst NICHT gespeichert.

create schema if not exists eisen;
revoke all on schema eisen from public, anon, authenticated;

create table eisen.profiles (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  username    text not null check (username ~ '^[a-z0-9_]{3,20}$'),
  bio         text not null default '' check (char_length(bio) <= 200),
  share_bio   boolean not null default false,
  birth_year  int check (birth_year between 1900 and 2100),
  goal        text check (goal in ('muskelaufbau', 'kraft', 'abnehmen', 'fitness')),
  experience  text check (experience in ('einsteiger', 'fortgeschritten', 'profi')),
  -- Rolle ist vom Nutzer nicht änderbar; der Admin-Bereich folgt später.
  role        text not null default 'user' check (role in ('user', 'admin')),
  consent_at  timestamptz not null,
  created_at  timestamptz not null default now()
);
create unique index profiles_username_key on eisen.profiles (username);

create table eisen.friendships (
  id          uuid primary key default gen_random_uuid(),
  requester   uuid not null references eisen.profiles (user_id) on delete cascade,
  addressee   uuid not null references eisen.profiles (user_id) on delete cascade,
  status      text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at  timestamptz not null default now(),
  check (requester <> addressee)
);
create unique index friendships_pair_key
  on eisen.friendships (least(requester, addressee), greatest(requester, addressee));
create index friendships_requester_idx on eisen.friendships (requester);
create index friendships_addressee_idx on eisen.friendships (addressee);

-- Ein Plan liegt hier nur, bis der Empfänger ihn übernimmt oder ablehnt.
-- Endet die Freundschaft, verschwindet er mit.
create table eisen.shared_plans (
  id             uuid primary key default gen_random_uuid(),
  friendship_id  uuid not null references eisen.friendships (id) on delete cascade,
  sender         uuid not null references eisen.profiles (user_id) on delete cascade,
  recipient      uuid not null references eisen.profiles (user_id) on delete cascade,
  name           text not null check (char_length(name) between 1 and 60),
  payload        jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 40000),
  created_at     timestamptz not null default now()
);
create index shared_plans_recipient_idx on eisen.shared_plans (recipient);
create index shared_plans_sender_idx on eisen.shared_plans (sender);
create index shared_plans_friendship_idx on eisen.shared_plans (friendship_id);

-- Bremse gegen das Durchprobieren von Benutzernamen.
create table eisen.lookups (
  user_id  uuid not null references eisen.profiles (user_id) on delete cascade,
  at       timestamptz not null default now()
);
create index lookups_user_idx on eisen.lookups (user_id, at);

-- Zweite Sperre: selbst mit versehentlich vergebenen Rechten liefert RLS ohne Regel nichts.
alter table eisen.profiles     enable row level security;
alter table eisen.friendships  enable row level security;
alter table eisen.shared_plans enable row level security;
alter table eisen.lookups      enable row level security;
revoke all on all tables in schema eisen from public, anon, authenticated;

-- Wer fragt? Nur angemeldete Nutzer mit bestätigter E-Mail.
create function eisen.me() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v uuid := auth.uid();
begin
  if v is null or not exists (
    select 1 from auth.users u where u.id = v and u.email_confirmed_at is not null
  ) then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  return v;
end $$;

-- Wie eisen.me(), aber mit angelegtem Profil. Sperrt die Profilzeile, damit
-- Mengengrenzen auch bei gleichzeitigen Anfragen halten.
create function eisen.me_locked() returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid := eisen.me();
begin
  perform 1 from eisen.profiles p where p.user_id = v for update;
  if not found then
    raise exception 'no_profile' using errcode = '42501';
  end if;
  return v;
end $$;

-- ---------- Profil ----------

create function public.my_profile() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'username', p.username, 'bio', p.bio, 'share_bio', p.share_bio,
    'birth_year', p.birth_year, 'goal', p.goal, 'experience', p.experience)
  from eisen.profiles p where p.user_id = eisen.me()
$$;

create function public.save_profile(
  p_username text, p_bio text, p_share_bio boolean, p_birth_year int,
  p_goal text, p_experience text, p_consent boolean default false
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v uuid := eisen.me();
  v_name text := lower(btrim(coalesce(p_username, '')));
begin
  if v_name !~ '^[a-z0-9_]{3,20}$' then return 'username_invalid'; end if;
  if char_length(coalesce(p_bio, '')) > 200 then return 'bio_too_long'; end if;
  if p_birth_year is not null and (
       p_birth_year < 1900 or extract(year from now())::int - p_birth_year < 16) then
    return 'too_young';
  end if;

  update eisen.profiles set
    username = v_name, bio = btrim(coalesce(p_bio, '')), share_bio = coalesce(p_share_bio, false),
    birth_year = p_birth_year, goal = p_goal, experience = p_experience
  where user_id = v;
  if not found then
    if p_consent is not true then return 'consent_missing'; end if;
    insert into eisen.profiles (user_id, username, bio, share_bio, birth_year, goal, experience, consent_at)
    values (v, v_name, btrim(coalesce(p_bio, '')), coalesce(p_share_bio, false),
            p_birth_year, p_goal, p_experience, now());
  end if;
  return 'ok';
exception
  when unique_violation then return 'username_taken';
  when check_violation then return 'invalid';
end $$;

-- Löscht das Konto mit Profil, Freundschaften und geteilten Plänen, sofort und endgültig.
-- Verlangt eine Anmeldung mit Passwort in den letzten 5 Minuten: ein liegen gelassenes
-- Handy oder ein gestohlener alter Zugang reicht nicht.
create function public.delete_my_account() returns text
language plpgsql security definer set search_path = '' as $$
declare
  v uuid := eisen.me();
  v_last double precision;
begin
  select max((a ->> 'timestamp')::double precision) into v_last
  from jsonb_array_elements(
    case when jsonb_typeof(auth.jwt() -> 'amr') = 'array' then auth.jwt() -> 'amr' else '[]'::jsonb end) a
  where a ->> 'method' = 'password';
  if v_last is null or v_last < extract(epoch from now()) - 300 then
    return 'reauth_required';
  end if;
  delete from auth.users where id = v;
  return 'ok';
end $$;

-- ---------- Freunde ----------

-- Sichtbar sind nur Benutzername und, falls freigegeben, die Bio von Freunden.
-- Alter, Ziel, Erfahrung und E-Mail gibt keine Funktion an andere heraus.
create function public.my_friends() returns jsonb
language sql stable security definer set search_path = '' as $$
  with m as (select eisen.me() as id),
  f as (
    select fr.id, fr.status, fr.requester = m.id as mine, p.username,
           case when fr.status = 'accepted' and p.share_bio then p.bio else '' end as bio
    from m
    join eisen.friendships fr on m.id in (fr.requester, fr.addressee)
    join eisen.profiles p on p.user_id = case when fr.requester = m.id then fr.addressee else fr.requester end
  )
  select jsonb_build_object(
    'friends',  coalesce(jsonb_agg(jsonb_build_object('id', id, 'username', username, 'bio', bio) order by username)
                filter (where status = 'accepted'), '[]'::jsonb),
    'incoming', coalesce(jsonb_agg(jsonb_build_object('id', id, 'username', username) order by username)
                filter (where status = 'pending' and not mine), '[]'::jsonb),
    -- Abgelehnte Anfragen sehen für den Absender weiter offen aus.
    'outgoing', coalesce(jsonb_agg(jsonb_build_object('id', id, 'username', username) order by username)
                filter (where status in ('pending', 'declined') and mine), '[]'::jsonb))
  from f
$$;

create function public.add_friend(p_username text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v uuid := eisen.me_locked();
  v_other uuid;
  r eisen.friendships;
begin
  delete from eisen.lookups where user_id = v and at < now() - interval '1 hour';
  if (select count(*) from eisen.lookups where user_id = v) >= 20 then return 'too_many'; end if;
  insert into eisen.lookups (user_id) values (v);

  select user_id into v_other from eisen.profiles where username = lower(btrim(coalesce(p_username, '')));
  if v_other is null then return 'not_found'; end if;
  if v_other = v then return 'self'; end if;

  select * into r from eisen.friendships
  where least(requester, addressee) = least(v, v_other)
    and greatest(requester, addressee) = greatest(v, v_other)
  for update;

  if found then
    if r.status = 'accepted' then return 'already_friends'; end if;
    if r.requester = v then return 'sent'; end if;
    if r.status = 'pending' then
      update eisen.friendships set status = 'accepted' where id = r.id;
      return 'accepted';
    end if;
    -- Ich hatte abgelehnt und frage jetzt selbst an.
    update eisen.friendships set requester = v, addressee = v_other, status = 'pending', created_at = now()
    where id = r.id;
    return 'sent';
  end if;

  insert into eisen.friendships (requester, addressee) values (v, v_other)
  on conflict do nothing;
  return 'sent';
end $$;

create function public.answer_friend(p_id uuid, p_accept boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare v uuid := eisen.me();
begin
  update eisen.friendships
  set status = case when p_accept then 'accepted' else 'declined' end
  where id = p_id and addressee = v and status = 'pending';
  return case when found then 'ok' else 'not_found' end;
end $$;

-- Freund entfernen oder eigene Anfrage zurückziehen.
-- Eine abgelehnte Anfrage bleibt gesperrt, damit niemand immer wieder neu anfragt.
create function public.remove_friend(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v uuid := eisen.me();
begin
  delete from eisen.friendships
  where id = p_id and (
    (status = 'accepted' and v in (requester, addressee)) or (status = 'pending' and requester = v));
  return case when found then 'ok' else 'not_found' end;
end $$;

-- ---------- Pläne teilen ----------

create function public.share_plan(p_friendship uuid, p_name text, p_payload jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v uuid := eisen.me_locked();
  v_to uuid;
begin
  select case when requester = v then addressee else requester end into v_to
  from eisen.friendships
  where id = p_friendship and status = 'accepted' and v in (requester, addressee)
  for share;
  if v_to is null then return 'not_friends'; end if;
  if (select count(*) from eisen.shared_plans where sender = v and recipient = v_to) >= 10 then
    return 'too_many';
  end if;
  insert into eisen.shared_plans (friendship_id, sender, recipient, name, payload)
  values (p_friendship, v, v_to, left(btrim(p_name), 60), p_payload);
  return 'ok';
exception
  when check_violation or not_null_violation then return 'invalid';
end $$;

create function public.my_inbox() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', s.id, 'name', s.name, 'from', p.username, 'payload', s.payload) order by s.created_at desc), '[]'::jsonb)
  from eisen.shared_plans s join eisen.profiles p on p.user_id = s.sender
  where s.recipient = eisen.me()
$$;

create function public.remove_shared_plan(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v uuid := eisen.me();
begin
  delete from eisen.shared_plans where id = p_id and recipient = v;
  return case when found then 'ok' else 'not_found' end;
end $$;

-- ---------- Rechte ----------
-- Supabase gibt neuen Funktionen in "public" automatisch Rechte für alle. Hier wieder entziehen.

revoke all on all functions in schema eisen from public, anon, authenticated;

revoke all on function
  public.my_profile(),
  public.save_profile(text, text, boolean, int, text, text, boolean),
  public.delete_my_account(),
  public.my_friends(),
  public.add_friend(text),
  public.answer_friend(uuid, boolean),
  public.remove_friend(uuid),
  public.share_plan(uuid, text, jsonb),
  public.my_inbox(),
  public.remove_shared_plan(uuid)
from public, anon, authenticated;

grant execute on function
  public.my_profile(),
  public.save_profile(text, text, boolean, int, text, text, boolean),
  public.delete_my_account(),
  public.my_friends(),
  public.add_friend(text),
  public.answer_friend(uuid, boolean),
  public.remove_friend(uuid),
  public.share_plan(uuid, text, jsonb),
  public.my_inbox(),
  public.remove_shared_plan(uuid)
to authenticated;
