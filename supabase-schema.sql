-- 1. Create the Portfolio Table (stores all dynamic data)
CREATE TABLE IF NOT EXISTS portfolio (
  id integer PRIMARY KEY,
  content jsonb NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create the Contacts Table (stores messages from the contact form)
CREATE TABLE IF NOT EXISTS contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  message text NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Create the Admin Auth Table (stores the admin panel passphrase)
CREATE TABLE IF NOT EXISTS admin_auth (
  id text PRIMARY KEY,
  password text NOT NULL
);

-- Insert the default admin password record
INSERT INTO admin_auth (id, password) VALUES ('admin', 'gowthamsech1') ON CONFLICT (id) DO NOTHING;

-- 4. Configure Row Level Security (RLS)
-- Enable RLS on all tables
ALTER TABLE portfolio ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_auth ENABLE ROW LEVEL SECURITY;

-- Since the app handles its own client-side admin login, we need to allow public access via the anon key.
-- (If you want to secure this further, you would implement Supabase Auth, but this matches the current code)

-- Portfolio Policies (Allow Read & Update for Admin Panel)
CREATE POLICY "Allow public read access to portfolio" ON portfolio FOR SELECT USING (true);
CREATE POLICY "Allow public insert/update to portfolio" ON portfolio FOR ALL USING (true);

-- Contacts Policies (Allow Contact Form to Insert, Admin Panel to Select/Delete)
CREATE POLICY "Allow public insert contacts" ON contacts FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public read contacts" ON contacts FOR SELECT USING (true);
CREATE POLICY "Allow public delete contacts" ON contacts FOR DELETE USING (true);

-- Admin Auth Policies (Allow Admin Panel to check passphrase)
CREATE POLICY "Allow public read admin_auth" ON admin_auth FOR SELECT USING (true);
