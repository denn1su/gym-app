-- Prüft die Zugriffsregeln. Aufruf: supabase/tests/run.sh
\set ON_ERROR_STOP on
begin;
create schema t; grant usage on schema t to anon, authenticated;
create function t.eq(what text, got text, want text) returns void language plpgsql as $$
begin
  if got is distinct from want then raise exception 'FEHLER %: % statt %', what, got, want; end if;
  raise notice 'ok  %', what;
end $$;
create function t.denied(what text, q text) returns void language plpgsql as $$
begin
  begin execute q; exception when insufficient_privilege then raise notice 'ok  %', what; return; end;
  raise exception 'FEHLER %: war erlaubt', what;
end $$;
create function t.act(u text, amr_age int default 0) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', jsonb_build_object('sub', u, 'role', 'authenticated', 'amr',
    jsonb_build_array(jsonb_build_object('method', 'password', 'timestamp', extract(epoch from now())::bigint - amr_age)))::text, true);
end $$;
grant execute on all functions in schema t to anon, authenticated;

insert into auth.users (id, email, email_confirmed_at) values
 ('00000000-0000-0000-0000-00000000000a', 'a@test', now()),
 ('00000000-0000-0000-0000-00000000000b', 'b@test', now()),
 ('00000000-0000-0000-0000-00000000000c', 'c@test', now()),
 ('00000000-0000-0000-0000-00000000000d', 'd@test', null);
\set A '00000000-0000-0000-0000-00000000000a'
\set B '00000000-0000-0000-0000-00000000000b'
\set C '00000000-0000-0000-0000-00000000000c'
\set D '00000000-0000-0000-0000-00000000000d'

-- ohne Anmeldung
set local role anon;
select t.denied('anonym: Profil', 'select public.my_profile()');
select t.denied('anonym: Freunde', 'select public.my_friends()');
select t.denied('anonym: Freund suchen', 'select public.add_friend(''anna'')');
select t.denied('anonym: Konto löschen', 'select public.delete_my_account()');
select t.denied('anonym: Tabelle', 'select * from eisen.profiles');

-- angemeldet: Tabellen und interne Funktionen bleiben zu
set local role authenticated;
select t.act(:'A');
select t.denied('Tabelle profiles', 'select * from eisen.profiles');
select t.denied('Tabelle friendships', 'select * from eisen.friendships');
select t.denied('Tabelle shared_plans', 'select * from eisen.shared_plans');
select t.denied('Tabelle auth.users', 'select * from auth.users');
select t.denied('sich selbst zum Admin machen', 'update eisen.profiles set role = ''admin''');
select t.denied('interne Funktion', 'select eisen.me()');

-- unbestätigte E-Mail
select t.act(:'D');
select t.denied('unbestätigt: Profil anlegen', 'select public.save_profile(''dora'','''',false,1990,null,null,true)');

-- Profile
select t.act(:'A');
select t.denied('ohne Profil kein Freund', 'select public.add_friend(''bob'')');
select t.eq('ohne Einwilligung', public.save_profile('anna','',false,1990,null,null), 'consent_missing');
select t.eq('zu jung', public.save_profile('anna','',false,extract(year from now())::int - 12,null,null,true), 'too_young');
select t.eq('ungültiger Name', public.save_profile('<b>x','',false,1990,null,null,true), 'username_invalid');
select t.eq('Profil A', public.save_profile('Anna','geheim',false,1990,'kraft','profi',true), 'ok');
select t.act(:'B');
select t.eq('Name vergeben', public.save_profile('ANNA','',false,null,null,null,true), 'username_taken');
select t.eq('Profil B', public.save_profile('bob','hallo',true,1985,null,null,true), 'ok');
select t.act(:'C');
select t.eq('Profil C', public.save_profile('carl','',true,null,null,null,true), 'ok');
select t.eq('nur eigenes Profil', public.my_profile() ->> 'username', 'carl');

-- Freundschaft
select t.act(:'A');
select t.eq('unbekannt', public.add_friend('niemand'), 'not_found');
select t.eq('sich selbst', public.add_friend('anna'), 'self');
select t.eq('Anfrage', public.add_friend('Bob'), 'sent');
select t.eq('Anfrage zeigt keine Bio', public.my_friends() -> 'outgoing' -> 0 ->> 'bio', null);
select (public.my_friends() -> 'outgoing' -> 0 ->> 'id') as f \gset
select t.eq('eigene Anfrage nicht selbst annehmen', public.answer_friend(:'f', true), 'not_found');
select t.eq('kein Teilen vor dem Annehmen', public.share_plan(:'f','P','{"d":[]}'), 'not_friends');
select t.act(:'C');
select t.eq('Fremder nimmt nicht an', public.answer_friend(:'f', true), 'not_found');
select t.eq('Fremder löscht nicht', public.remove_friend(:'f'), 'not_found');
select t.eq('Fremder sieht nichts', public.my_friends()::text, '{"friends": [], "incoming": [], "outgoing": []}');
select t.act(:'B');
select t.eq('annehmen', public.answer_friend(:'f', true), 'ok');
select t.eq('B sieht nur Name, Bio nicht freigegeben', (public.my_friends() -> 'friends' -> 0) - 'id' #>> '{}', '{"bio": "", "username": "anna"}');
select t.act(:'A');
select t.eq('A sieht freigegebene Bio, sonst nichts', (public.my_friends() -> 'friends' -> 0) - 'id' #>> '{}', '{"bio": "hallo", "username": "bob"}');

-- Pläne
select t.eq('teilen', public.share_plan(:'f','Push','{"d":[]}'), 'ok');
select t.eq('kein Objekt', public.share_plan(:'f','Push','[]'), 'invalid');
select t.eq('zu groß', public.share_plan(:'f','Push', jsonb_build_object('x', repeat('a', 50000))), 'invalid');
select t.eq('Absender hat leeren Eingang', public.my_inbox()::text, '[]');
select t.act(:'C');
select t.eq('Fremder teilt nicht mit', public.share_plan(:'f','X','{}'), 'not_friends');
select t.eq('Fremder sieht Plan nicht', public.my_inbox()::text, '[]');
select t.act(:'B');
select t.eq('Empfänger sieht Plan', public.my_inbox() -> 0 ->> 'from', 'anna');
select (public.my_inbox() -> 0 ->> 'id') as s \gset
select t.act(:'C');
select t.eq('Fremder löscht Plan nicht', public.remove_shared_plan(:'s'), 'not_found');

-- Ablehnen sperrt erneutes Anfragen
select t.eq('C fragt B', public.add_friend('bob'), 'sent');
select t.act(:'B');
select (public.my_friends() -> 'incoming' -> 0 ->> 'id') as g \gset
select t.eq('B lehnt ab', public.answer_friend(:'g', false), 'ok');
select t.act(:'C');
select t.eq('erneut anfragen', public.add_friend('bob'), 'sent');
select t.eq('abgelehnt nicht löschbar', public.remove_friend(:'g'), 'not_found');
select t.act(:'B');
select t.eq('B sieht keine neue Anfrage', jsonb_array_length(public.my_friends() -> 'incoming')::text, '0');

-- Suchbremse
select t.act(:'C');
do $$ begin for i in 1..19 loop perform public.add_friend('x' || i || 'y'); end loop; end $$;
select t.eq('Suchbremse', public.add_friend('anna'), 'too_many');

-- Konto löschen
select t.act(:'A', 3600);
select t.eq('alte Anmeldung löscht nicht', public.delete_my_account(), 'reauth_required');
select t.act(:'A');
select t.eq('Konto löschen', public.delete_my_account(), 'ok');
select t.denied('gelöscht: Zugang tot', 'select public.my_profile()');
reset role;
select t.eq('Anmeldung weg', (select count(*) from auth.users where id = :'A')::text, '0');
select t.eq('Profil weg', (select count(*) from eisen.profiles where user_id = :'A')::text, '0');
select t.eq('Freundschaft weg', (select count(*) from eisen.friendships where id = :'f')::text, '0');
select t.eq('Plan weg', (select count(*) from eisen.shared_plans)::text, '0');
select t.eq('andere Konten bleiben', (select count(*) from eisen.profiles)::text, '2');
rollback;
