-- Found while testing the Android app. Applied to production on 2026-12-24 with an explicit OK.

-- 1. A profile is public only once its owner has picked a handle. Before that (Fit-only accounts included) nobody else
--    could find it on the site, but its name and photo could still be read through the API.
drop policy if exists "Profiles: public ones are readable" on public.profiles;
create policy "Profiles: public ones are readable"
  on public.profiles for select
  using ((is_public and handle is not null) or (select auth.uid()) = id);

-- 2. Owners may only switch reminders on a bot link. Which chat it points to is set by the bot (service role).
revoke update on public.telegram_links, public.whatsapp_links, public.fit_telegram_links from anon, authenticated;
grant update (remind) on public.telegram_links, public.whatsapp_links to authenticated;

-- 3. The share card is drawn on the server, which downloads this address: only Google's photo hosts are allowed.
alter table public.profiles drop constraint if exists profiles_avatar_url_google;
alter table public.profiles add constraint profiles_avatar_url_google
  check (avatar_url is null or avatar_url ~ '^https://lh[0-9]+\.googleusercontent\.com/');

-- 4. A Google name with < or > broke sign-up, because display_name refuses them.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare photo text := new.raw_user_meta_data ->> 'avatar_url';
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(regexp_replace(coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(new.email, '@', 1),
      ''
    ), '[<>]', '', 'g'), 50),
    case when photo ~ '^https://lh[0-9]+\.googleusercontent\.com/' then photo end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
