CREATE TABLE second_factors (
  auth_user_id text PRIMARY KEY,
  method text CHECK (method IN ('app','email')),
  secret text,
  last_step bigint NOT NULL DEFAULT 0,
  pending_method text CHECK (pending_method IN ('app','email')),
  pending_secret text,
  mail_code_hash text,
  mail_code_expires_at timestamptz,
  mail_code_sent_at timestamptz,
  failures int NOT NULL DEFAULT 0,
  locked_until timestamptz,
  enabled_at timestamptz,
  CHECK (method IS DISTINCT FROM 'app' OR secret IS NOT NULL)
);
CREATE TABLE second_factor_recovery_codes (
  auth_user_id text NOT NULL REFERENCES second_factors(auth_user_id) ON DELETE CASCADE,
  code_hash text NOT NULL,
  used_at timestamptz,
  PRIMARY KEY (auth_user_id, code_hash)
);
CREATE TABLE second_factor_sessions (
  session_hash text PRIMARY KEY,
  auth_user_id text NOT NULL REFERENCES second_factors(auth_user_id) ON DELETE CASCADE,
  passed_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX second_factor_sessions_user ON second_factor_sessions(auth_user_id);
