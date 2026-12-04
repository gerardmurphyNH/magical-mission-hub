-- "Email it to me" send log, used only to rate-limit the email-printable
-- Netlify Function. Run this in the Supabase SQL editor for the Wiggly Tooth
-- Workshop project. Idempotent, safe to re-run.
--
-- Privacy: stores a SHA-256 hash of the recipient address (salted with the
-- server-only MODERATION_SECRET), never the address itself, plus which
-- printable was sent. Rows older than 30 days are useless for the caps and
-- can be deleted at any time.
--
-- Safety model: written and read only by the function with the service role
-- key (bypasses RLS). RLS is on with no policies, so anon/authenticated
-- clients can't read or write it.

create extension if not exists "pgcrypto";

create table if not exists public.printable_email_sends (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  recipient_hash  text not null check (char_length(recipient_hash) = 64),
  printable       text not null check (char_length(printable) <= 80),
  page            text check (page is null or char_length(page) <= 80)
);

alter table public.printable_email_sends enable row level security;

create index if not exists printable_email_sends_recipient_idx
  on public.printable_email_sends (recipient_hash, created_at desc);
create index if not exists printable_email_sends_created_idx
  on public.printable_email_sends (created_at desc);

revoke all on public.printable_email_sends from anon, authenticated;
