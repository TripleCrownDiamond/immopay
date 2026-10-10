-- Owner and agency operations: lease terms, recorded and declared payments,
-- payment allocations, receipts issued from payments and payout accounts.
-- Additive only: existing rows keep working with the defaults below.

ALTER TABLE leases
  ADD COLUMN IF NOT EXISTS due_day smallint NOT NULL DEFAULT 5 CHECK (due_day BETWEEN 1 AND 28),
  ADD COLUMN IF NOT EXISTS deposit_amount bigint NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE properties ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE units ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE payments
  ADD COLUMN IF NOT EXISTS payment_date date,
  ADD COLUMN IF NOT EXISTS bank_reference text CHECK (length(bank_reference) <= 80),
  ADD COLUMN IF NOT EXISTS note text CHECK (length(note) <= 300),
  ADD COLUMN IF NOT EXISTS recorded_by_auth_user_id text REFERENCES profiles(auth_user_id),
  ADD COLUMN IF NOT EXISTS declared_by_auth_user_id text REFERENCES profiles(auth_user_id),
  ADD COLUMN IF NOT EXISTS reviewed_by_auth_user_id text REFERENCES profiles(auth_user_id),
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS rejection_reason text CHECK (length(rejection_reason) <= 300),
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_method_check;
ALTER TABLE payments ADD CONSTRAINT payments_method_check
  CHECK (method IN ('mobile_money','card','cash','bank_transfer','bank_deposit','cheque','other')) NOT VALID;

CREATE INDEX IF NOT EXISTS payments_pending_idx ON payments(organization_id, created_at DESC) WHERE status='pending';

CREATE TABLE IF NOT EXISTS payment_allocations (
  payment_id uuid NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  rent_due_id uuid NOT NULL REFERENCES rent_dues(id) ON DELETE CASCADE,
  amount bigint NOT NULL CHECK (amount > 0),
  PRIMARY KEY (payment_id, rent_due_id)
);

ALTER TABLE receipts ADD COLUMN IF NOT EXISTS payment_id uuid REFERENCES payments(id);

-- Where tenants can pay outside ImmoPay (bank account or Mobile Money number).
CREATE TABLE IF NOT EXISTS payout_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('bank','mobile_money')),
  label text NOT NULL CHECK (length(label) BETWEEN 2 AND 80),
  holder_name text NOT NULL CHECK (length(holder_name) BETWEEN 2 AND 120),
  account_number text NOT NULL CHECK (length(account_number) BETWEEN 4 AND 60),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS payout_accounts_org_idx ON payout_accounts(organization_id);
