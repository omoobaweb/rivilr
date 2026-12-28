-- RIVILR Phase 1: identity, organisations and project workspaces.
create extension if not exists pgcrypto;
create table if not exists public.organisations (
 id uuid primary key default gen_random_uuid(), name text not null check(char_length(trim(name)) between 2 and 120),
 slug text not null unique, created_by uuid not null references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.org_memberships (
 id uuid primary key default gen_random_uuid(), organisation_id uuid not null references public.organisations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'member' check(role in ('owner','member')),
 status text not null default 'active' check(status in ('active','invited','suspended')),
 created_at timestamptz not null default now(), unique(organisation_id,user_id)
);
create index if not exists org_memberships_user_idx on public.org_memberships(user_id,status);
create index if not exists org_memberships_org_idx on public.org_memberships(organisation_id,status);
create table if not exists public.projects (
 id uuid primary key default gen_random_uuid(), organisation_id uuid not null references public.organisations(id) on delete cascade,
 name text not null check(char_length(trim(name)) between 2 and 80),
 description text not null default '' check(char_length(description)<=500),
 status text not null default 'active' check(status in ('active','archived')),
 created_by uuid not null references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists projects_org_updated_idx on public.projects(organisation_id,updated_at desc);
create table if not exists public.audit_events (
 id uuid primary key default gen_random_uuid(), organisation_id uuid not null references public.organisations(id) on delete cascade,
 actor_id uuid references auth.users(id) on delete set null, action text not null, resource_type text not null,
 resource_id uuid, metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create index if not exists audit_events_org_created_idx on public.audit_events(organisation_id,created_at desc);

create or replace function public.is_org_member(target_organisation_id uuid)
returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.org_memberships m where m.organisation_id=target_organisation_id and m.user_id=auth.uid() and m.status='active');
$$;
create or replace function public.is_org_owner(target_organisation_id uuid)
returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.org_memberships m where m.organisation_id=target_organisation_id and m.user_id=auth.uid() and m.role='owner' and m.status='active');
$$;
grant execute on function public.is_org_member(uuid) to authenticated;
grant execute on function public.is_org_owner(uuid) to authenticated;

create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at=now(); return new; end; $$;
drop trigger if exists organisations_set_updated_at on public.organisations;
create trigger organisations_set_updated_at before update on public.organisations for each row execute function public.set_updated_at();
drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at before update on public.projects for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public as $$
declare display_name text; new_organisation_id uuid; organisation_slug text;
begin
 display_name:=coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'),''),nullif(split_part(coalesce(new.email,'Researcher'),'@',1),''),'Researcher');
 display_name:=left(display_name,100);
 organisation_slug:=regexp_replace(lower(display_name),'[^a-z0-9]+','-','g')||'-'||substr(gen_random_uuid()::text,1,8);
 insert into public.organisations(name,slug,created_by) values(left(display_name||'''s workspace',120),organisation_slug,new.id) returning id into new_organisation_id;
 insert into public.org_memberships(organisation_id,user_id,role,status) values(new_organisation_id,new.id,'owner','active');
 return new;
end; $$;
drop trigger if exists on_auth_user_created_rivilr on auth.users;
create trigger on_auth_user_created_rivilr after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.log_project_change()
returns trigger language plpgsql security definer set search_path=public as $$
declare target record; action_name text;
begin
 if tg_op='DELETE' then target:=old; action_name:='project.deleted';
 elsif tg_op='INSERT' then target:=new; action_name:='project.created';
 else target:=new; action_name:='project.updated'; end if;
 insert into public.audit_events(organisation_id,actor_id,action,resource_type,resource_id,metadata)
 values(target.organisation_id,auth.uid(),action_name,'project',target.id,jsonb_build_object('name',target.name,'status',target.status));
 if tg_op='DELETE' then return old; end if; return new;
end; $$;
drop trigger if exists projects_audit_change on public.projects;
create trigger projects_audit_change after insert or update or delete on public.projects for each row execute function public.log_project_change();

alter table public.organisations enable row level security;
alter table public.org_memberships enable row level security;
alter table public.projects enable row level security;
alter table public.audit_events enable row level security;
grant select on public.organisations,public.org_memberships,public.audit_events to authenticated;
grant select,delete on public.projects to authenticated;
grant insert (organisation_id,name,description,created_by) on public.projects to authenticated;
grant update (name,description,status) on public.projects to authenticated;

drop policy if exists organisations_select_member on public.organisations;
create policy organisations_select_member on public.organisations for select to authenticated using(public.is_org_member(id));
drop policy if exists memberships_select_self_or_owner on public.org_memberships;
create policy memberships_select_self_or_owner on public.org_memberships for select to authenticated using(user_id=auth.uid() or public.is_org_owner(organisation_id));
drop policy if exists projects_select_member on public.projects;
create policy projects_select_member on public.projects for select to authenticated using(public.is_org_member(organisation_id));
drop policy if exists projects_insert_member on public.projects;
create policy projects_insert_member on public.projects for insert to authenticated with check(created_by=auth.uid() and public.is_org_member(organisation_id));
drop policy if exists projects_update_member on public.projects;
create policy projects_update_member on public.projects for update to authenticated using(public.is_org_member(organisation_id)) with check(public.is_org_member(organisation_id));
drop policy if exists projects_delete_owner on public.projects;
create policy projects_delete_owner on public.projects for delete to authenticated using(public.is_org_owner(organisation_id));
drop policy if exists audit_events_select_member on public.audit_events;
create policy audit_events_select_member on public.audit_events for select to authenticated using(public.is_org_member(organisation_id));

-- No direct client writes to organisations, memberships or audit events.
-- Organisation creation and project audit writes are performed by trusted triggers.
