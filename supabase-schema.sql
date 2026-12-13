-- 1. Create the Portfolio Table (stores public portfolio data & visit counter)
CREATE TABLE IF NOT EXISTS portfolio (
  id integer PRIMARY KEY,
  content jsonb NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create the Contacts Table (stores messages from the contact form + AI reply details)
CREATE TABLE IF NOT EXISTS contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  message text NOT NULL,
  ai_reply_subject text,
  ai_reply_body text,
  ai_reply_source text,
  ai_replied_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE contacts ADD COLUMN IF NOT EXISTS ai_reply_subject text;
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS ai_reply_body text;
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS ai_reply_source text;
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS ai_replied_at timestamp with time zone;

-- 3. Create the Admin Auth Table (stores ONLY server-hashed passphrases, never plaintext)
CREATE TABLE IF NOT EXISTS admin_auth (
  id text PRIMARY KEY,
  password text NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Remove any legacy plaintext passphrase rows (server will store scrypt:... hashes via service_role)
DELETE FROM admin_auth WHERE password IS NOT NULL AND password NOT LIKE 'scrypt:%';

-- 4. Configure Strict Row Level Security (RLS)
ALTER TABLE portfolio ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_auth ENABLE ROW LEVEL SECURITY;

-- Drop any legacy permissive public policies
DROP POLICY IF EXISTS "Allow public read access to portfolio" ON portfolio;
DROP POLICY IF EXISTS "Allow public insert/update to portfolio" ON portfolio;
DROP POLICY IF EXISTS "Allow public insert contacts" ON contacts;
DROP POLICY IF EXISTS "Allow public read contacts" ON contacts;
DROP POLICY IF EXISTS "Allow public delete contacts" ON contacts;
DROP POLICY IF EXISTS "Allow public read admin_auth" ON admin_auth;

-- Portfolio Policies:
-- Public visitors (anon/authenticated) may ONLY read the public portfolio row (id=1) and visit counter (id=999).
-- All writes to portfolio MUST go through the authenticated backend using SUPABASE_SERVICE_ROLE_KEY.
CREATE POLICY "Allow public read access to portfolio"
  ON portfolio
  FOR SELECT
  TO anon, authenticated
  USING (id IN (1, 999));

-- Contacts Policies:
-- No public SELECT, INSERT, UPDATE, or DELETE policies.
-- Submissions and admin inbox management are handled exclusively by backend routes using SUPABASE_SERVICE_ROLE_KEY.

-- Admin Auth Policies:
-- No public policies at all. Completely unreadable and unwritable by anon/authenticated roles.
-- Only backend routes using SUPABASE_SERVICE_ROLE_KEY can read or initialize the scrypt passphrase hash.
