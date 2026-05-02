create extension if not exists pgcrypto;

create type public.frequency_type as enum ('daily', 'weekly', 'custom');
create type public.receipt_visibility as enum ('private', 'friends', 'public');
create type public.receipt_status as enum ('active', 'archived');
create type public.log_status as enum ('logged', 'missed');
create type public.proof_type as enum ('manual', 'photo', 'integration', 'ai_verified');
create type public.verified_status as enum ('unverified', 'pending', 'verified', 'rejected');
create type public.feed_event_type as enum ('logged', 'missed', 'streak_milestone', 'streak_broken', 'weekly_summary', 'new_receipt');
create type public.feed_visibility as enum ('friends', 'public');
create type public.friendship_status as enum ('pending', 'accepted', 'blocked');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  avatar_url text,
  member_number integer generated always as identity unique,
  created_at timestamptz not null default now()
);

create table public.public_profiles (
  id uuid primary key references public.profiles(id) on delete cascade,
  name text not null,
  avatar_url text,
  member_number integer not null unique
);

create unique index profiles_email_lower_unique
  on public.profiles (lower(email));

create table public.receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  category text not null,
  frequency_type public.frequency_type not null,
  frequency_target integer not null default 1 check (frequency_target > 0),
  visibility public.receipt_visibility not null default 'private',
  stake_notify_friends boolean not null default false,
  stake_money_amount numeric(10, 2),
  proof_required boolean not null default false,
  status public.receipt_status not null default 'active',
  start_date date not null default current_date,
  created_at timestamptz not null default now()
);

create index receipts_active_by_user_idx
  on public.receipts (user_id)
  where status = 'active';

create table public.receipt_logs (
  id uuid primary key default gen_random_uuid(),
  receipt_id uuid not null references public.receipts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  log_date date not null,
  status public.log_status not null,
  proof_type public.proof_type not null default 'manual',
  proof_url text,
  note text,
  verified_status public.verified_status not null default 'unverified',
  ai_confidence_score numeric(5, 4),
  ai_review_reason text,
  created_at timestamptz not null default now(),
  unique (receipt_id, log_date)
);

create table public.feed_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  receipt_id uuid not null references public.receipts(id) on delete cascade,
  event_type public.feed_event_type not null,
  visibility public.feed_visibility not null,
  headline text not null,
  metadata jsonb not null default '{}'::jsonb,
  ranking_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  check (
    visibility <> 'public'
    or event_type in ('missed', 'streak_milestone', 'streak_broken', 'weekly_summary', 'new_receipt')
  )
);

create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  status public.friendship_status not null default 'pending',
  created_at timestamptz not null default now(),
  unique (requester_id, recipient_id),
  check (requester_id <> recipient_id)
);

create unique index friendships_unique_pair
  on public.friendships (
    least(requester_id, recipient_id),
    greatest(requester_id, recipient_id)
  );

create table public.feed_event_respects (
  id uuid primary key default gen_random_uuid(),
  feed_event_id uuid not null references public.feed_events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (feed_event_id, user_id)
);

-- VOLATILE ensures multi-row inserts/reactivations see rows already processed in the same statement.
create or replace function public.active_receipt_count(target_user_id uuid)
returns integer
language sql
volatile
set search_path = public
as $$
  select count(*)::integer
  from public.receipts
  where user_id = target_user_id and status = 'active';
$$;

create or replace function public.enforce_three_active_receipts()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.status = 'active'
  then
    if tg_op = 'INSERT'
      or old.status <> 'active'
      or old.user_id <> new.user_id
    then
      perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));

      if public.active_receipt_count(new.user_id) >= 3 then
        raise exception 'Users can have at most 3 active receipts';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.prevent_friendship_participant_changes()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.requester_id <> old.requester_id or new.recipient_id <> old.recipient_id then
    raise exception 'Friendship participants cannot be changed';
  end if;

  return new;
end;
$$;

create or replace function public.prevent_profile_email_changes()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.email is distinct from old.email then
    raise exception 'Profile email is managed by Supabase Auth';
  end if;

  return new;
end;
$$;

create or replace function public.sync_public_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.public_profiles (id, name, avatar_url, member_number)
  values (new.id, new.name, new.avatar_url, new.member_number)
  on conflict (id) do update
  set
    name = excluded.name,
    avatar_url = excluded.avatar_url,
    member_number = excluded.member_number;

  return new;
end;
$$;

create or replace function public.prevent_receipt_log_ledger_changes()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.log_date < current_date then
    raise exception 'Past receipt logs cannot be edited';
  end if;

  if new.receipt_id is distinct from old.receipt_id
    or new.user_id is distinct from old.user_id
    or new.log_date is distinct from old.log_date
    or new.status is distinct from old.status
  then
    raise exception 'Receipt log ledger fields cannot be changed';
  end if;

  return new;
end;
$$;

create or replace function public.find_profile_by_email(search_email text)
returns table (
  id uuid,
  name text,
  avatar_url text,
  member_number integer
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.name, p.avatar_url, p.member_number
  from public.profiles p
  where lower(p.email) = lower(search_email)
  limit 1;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data->>'name', ''),
      nullif(new.raw_user_meta_data->>'full_name', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'New member'
    ),
    coalesce(new.email, new.id::text || '@receipt.local'),
    nullif(new.raw_user_meta_data->>'avatar_url', '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger enforce_three_active_receipts_insert
before insert on public.receipts
for each row execute function public.enforce_three_active_receipts();

create trigger enforce_three_active_receipts_update
before update of status, user_id on public.receipts
for each row execute function public.enforce_three_active_receipts();

create trigger prevent_friendship_participant_changes
before update of requester_id, recipient_id on public.friendships
for each row execute function public.prevent_friendship_participant_changes();

create trigger prevent_profile_email_changes
before update of email on public.profiles
for each row execute function public.prevent_profile_email_changes();

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create trigger sync_public_profile
after insert or update of name, avatar_url on public.profiles
for each row execute function public.sync_public_profile();

create trigger prevent_receipt_log_ledger_changes
before update on public.receipt_logs
for each row execute function public.prevent_receipt_log_ledger_changes();

alter table public.profiles enable row level security;
alter table public.public_profiles enable row level security;
alter table public.receipts enable row level security;
alter table public.receipt_logs enable row level security;
alter table public.feed_events enable row level security;
alter table public.friendships enable row level security;
alter table public.feed_event_respects enable row level security;

revoke all on public.public_profiles from public;
grant select on public.public_profiles to authenticated;
revoke all on function public.active_receipt_count(uuid) from public;
revoke all on function public.enforce_three_active_receipts() from public;
revoke all on function public.prevent_friendship_participant_changes() from public;
revoke all on function public.prevent_profile_email_changes() from public;
revoke all on function public.find_profile_by_email(text) from public;
grant execute on function public.find_profile_by_email(text) to authenticated;
revoke all on function public.handle_new_user() from public;
revoke all on function public.sync_public_profile() from public;
revoke all on function public.prevent_receipt_log_ledger_changes() from public;

create policy "Users read own profile"
on public.profiles for select
to authenticated
using (id = auth.uid());

create policy "Users update own profile"
on public.profiles for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy "Public profiles are readable by authenticated users"
on public.public_profiles for select
to authenticated
using (true);

create policy "Receipt owners read own receipts"
on public.receipts for select
to authenticated
using (user_id = auth.uid());

create policy "Receipt owners create own receipts"
on public.receipts for insert
to authenticated
with check (user_id = auth.uid());

create policy "Receipt owners update own receipts"
on public.receipts for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "Public receipts are readable"
on public.receipts for select
to authenticated
using (visibility = 'public');

create policy "Friends receipts are readable by accepted friends"
on public.receipts for select
to authenticated
using (
  visibility = 'friends'
  and exists (
    select 1
    from public.friendships f
    where f.status = 'accepted'
      and (
        (f.requester_id = auth.uid() and f.recipient_id = receipts.user_id)
        or (f.recipient_id = auth.uid() and f.requester_id = receipts.user_id)
      )
  )
);

create policy "Receipt log owners read own logs"
on public.receipt_logs for select
to authenticated
using (user_id = auth.uid());

create policy "Receipt log owners create own logs"
on public.receipt_logs for insert
to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1
    from public.receipts r
    where r.id = receipt_logs.receipt_id
      and r.user_id = auth.uid()
  )
);

create policy "Receipt log owners update own logs"
on public.receipt_logs for update
to authenticated
using (user_id = auth.uid() and log_date = current_date)
with check (
  user_id = auth.uid()
  and log_date = current_date
  and exists (
    select 1
    from public.receipts r
    where r.id = receipt_logs.receipt_id
      and r.user_id = auth.uid()
  )
);

create policy "Readable logs follow receipt visibility"
on public.receipt_logs for select
to authenticated
using (
  exists (
    select 1 from public.receipts r
    where r.id = receipt_logs.receipt_id
      and (
        r.user_id = auth.uid()
        or r.visibility = 'public'
        or (
          r.visibility = 'friends'
          and exists (
            select 1 from public.friendships f
            where f.status = 'accepted'
              and (
                (f.requester_id = auth.uid() and f.recipient_id = r.user_id)
                or (f.recipient_id = auth.uid() and f.requester_id = r.user_id)
              )
          )
        )
      )
  )
);

create policy "Feed events follow visibility"
on public.feed_events for select
to authenticated
using (
  exists (
    select 1
    from public.receipts r
    where r.id = feed_events.receipt_id
      and (
        r.user_id = auth.uid()
        or (
          feed_events.visibility = 'public'
          and r.visibility = 'public'
        )
        or (
          feed_events.visibility = 'friends'
          and r.visibility in ('friends', 'public')
          and exists (
            select 1
            from public.friendships f
            where f.status = 'accepted'
              and (
                (f.requester_id = auth.uid() and f.recipient_id = r.user_id)
                or (f.recipient_id = auth.uid() and f.requester_id = r.user_id)
              )
          )
        )
      )
  )
);

create policy "Users create own feed events"
on public.feed_events for insert
to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1
    from public.receipts r
    where r.id = feed_events.receipt_id
      and r.user_id = auth.uid()
      and (
        (
          feed_events.visibility = 'public'
          and r.visibility = 'public'
          and feed_events.event_type in (
            'missed',
            'streak_milestone',
            'streak_broken',
            'weekly_summary',
            'new_receipt'
          )
        )
        or (feed_events.visibility = 'friends' and r.visibility in ('friends', 'public'))
      )
  )
);

create policy "Participants read own friendships"
on public.friendships for select
to authenticated
using (requester_id = auth.uid() or recipient_id = auth.uid());

create policy "Requesters create pending friendships"
on public.friendships for insert
to authenticated
with check (
  requester_id = auth.uid()
  and status = 'pending'
);

create policy "Recipients respond to pending friendships"
on public.friendships for update
to authenticated
using (
  recipient_id = auth.uid()
  and status = 'pending'
)
with check (
  recipient_id = auth.uid()
  and status in ('accepted', 'blocked')
);

create policy "Participants block friendships"
on public.friendships for update
to authenticated
using (
  (requester_id = auth.uid() or recipient_id = auth.uid())
  and status in ('pending', 'accepted')
)
with check (
  (requester_id = auth.uid() or recipient_id = auth.uid())
  and status = 'blocked'
);

create policy "Requesters cancel pending friendships"
on public.friendships for delete
to authenticated
using (
  requester_id = auth.uid()
  and status = 'pending'
);

create policy "Participants delete accepted friendships"
on public.friendships for delete
to authenticated
using (
  (requester_id = auth.uid() or recipient_id = auth.uid())
  and status = 'accepted'
);

create policy "Users read visible respects"
on public.feed_event_respects for select
to authenticated
using (
  exists (
    select 1 from public.feed_events e
    where e.id = feed_event_respects.feed_event_id
  )
);

create policy "Users respect visible events as self"
on public.feed_event_respects for insert
to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.feed_events e
    where e.id = feed_event_respects.feed_event_id
  )
);

create policy "Users remove own respect"
on public.feed_event_respects for delete
to authenticated
using (user_id = auth.uid());
