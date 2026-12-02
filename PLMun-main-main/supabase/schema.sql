-- PLMun Finance: draft database schema (PostgreSQL / Supabase)
create type user_role as enum
  ('Org President','Business Manager','Treasurer','Adviser','UPSO','OSA','VPSLD','UBC');
create type request_status as enum
  ('Pending Adviser','Pending UPSO','Pending OSA','Pending VPSLD','Approved','Rejected','Disbursed','Liquidated');

create table organizations (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  status text not null default 'Active',
  membership_fee_target numeric(12,2) default 0,
  created_at timestamptz default now()
);

-- linked to Supabase auth.users
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role user_role not null,
  org_id uuid references organizations(id)  -- null = university-wide office
);

create table membership_payments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id),
  member_name text not null,
  amount numeric(12,2) not null,
  paid_at date not null default current_date,
  recorded_by uuid references profiles(id)
);

create table budgets (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id),
  school_year text not null,
  category text not null,
  allocated numeric(12,2) not null,
  certified_by uuid references profiles(id),   -- Treasurer
  approved_by uuid references profiles(id),    -- Org President
  created_by uuid references profiles(id)
);

create table calendar_activities (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id),
  title text not null,
  activity_date date not null,
  status text default 'Planned',
  created_by uuid references profiles(id)
);

create table budget_requests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id),
  activity_id uuid references calendar_activities(id),
  title text not null,
  amount numeric(12,2) not null,
  status request_status not null default 'Pending Adviser',
  requested_by uuid references profiles(id),   -- Business Manager
  created_at timestamptz default now()
);

create table approvals (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references budget_requests(id) on delete cascade,
  approver_id uuid references profiles(id),
  approver_role user_role not null,
  decision text not null check (decision in ('Approved','Rejected')),
  remarks text,
  decided_at timestamptz default now()
);

create table disbursements (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references budget_requests(id),
  amount numeric(12,2) not null,
  released_by uuid references profiles(id),    -- UBC
  released_at timestamptz default now()
);

create table liquidations (
  id uuid primary key default gen_random_uuid(),
  disbursement_id uuid not null references disbursements(id),
  or_number text,
  or_date date,                                -- O.R. date
  amount_spent numeric(12,2) not null,
  submitted_by uuid references profiles(id)    -- Treasurer
);

create table audit_logs (
  id bigint generated always as identity primary key,
  user_id uuid references profiles(id),
  action text not null,
  module text not null,
  record_id text,
  details jsonb,
  created_at timestamptz default now()
);

-- Row Level Security: org roles see only their org; university offices see all
alter table organizations enable row level security;
alter table budget_requests enable row level security;
create or replace function my_org() returns uuid language sql stable as
  $$ select org_id from profiles where id = auth.uid() $$;
create policy org_scope on budget_requests for select
  using (my_org() is null or org_id = my_org());
create policy org_read on organizations for select
  using (my_org() is null or id = my_org());
-- TODO: add policies for insert/update per role, and for other tables
