-- RIVILR Phase 8: shared atomic rate-limit buckets for serverless deployments.
-- Bucket identifiers are HMAC digests; raw user IDs and IP addresses are never stored here.
create table if not exists public.api_rate_limits (
  bucket_key text not null check (bucket_key ~ '^[a-f0-9]{64}$'),
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0),
  expires_at timestamptz not null,
  primary key (bucket_key, window_started_at)
);
create index if not exists api_rate_limits_expiry_idx on public.api_rate_limits(expires_at);
