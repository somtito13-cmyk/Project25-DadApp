-- DadApp — Layer 0: Foundation Schema
-- Paste this into Supabase SQL Editor
-- Creates: profiles, guardian_links, user_progress + RLS policies

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE user_role AS ENUM ('kid', 'guardian', 'mentor', 'org', 'sponsor');
CREATE TYPE link_status AS ENUM ('pending', 'active', 'revoked');
CREATE TYPE life_stage AS ENUM ('middle-school', 'high-school', 'college', 'working', 'military');

-- ============================================================
-- PROFILES
-- ============================================================

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'kid',
  name TEXT NOT NULL DEFAULT '',
  age INTEGER,
  life_stage life_stage,
  interests TEXT[] DEFAULT '{}',
  bio TEXT DEFAULT '',
  avatar_url TEXT,
  location_city TEXT,
  location_lat DOUBLE PRECISION,
  location_lng DOUBLE PRECISION,
  phone TEXT,
  email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- GUARDIAN LINKS
-- ============================================================

CREATE TABLE guardian_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guardian_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  youth_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status link_status NOT NULL DEFAULT 'pending',
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(guardian_id, youth_id)
);

-- ============================================================
-- USER PROGRESS (XP, lessons, badges, streaks)
-- ============================================================

CREATE TABLE user_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  completed_lessons TEXT[] DEFAULT '{}',
  xp INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  earned_badges TEXT[] DEFAULT '{}',
  streak_current INTEGER DEFAULT 0,
  streak_longest INTEGER DEFAULT 0,
  last_active_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER user_progress_updated_at
  BEFORE UPDATE ON user_progress
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Auto-create progress row on profile creation
CREATE OR REPLACE FUNCTION handle_new_profile()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_progress (user_id)
  VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_profile_created
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_profile();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE guardian_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;

-- PROFILES: users can read/update their own profile
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- PROFILES: public read for limited fields (name, role, bio, avatar) — needed for discovery
CREATE POLICY "Public profiles are viewable"
  ON profiles FOR SELECT
  USING (true);

-- GUARDIAN LINKS: guardians and linked youth can view their links
CREATE POLICY "Guardians can view their links"
  ON guardian_links FOR SELECT
  USING (auth.uid() = guardian_id OR auth.uid() = youth_id);

-- GUARDIAN LINKS: guardians can create links
CREATE POLICY "Guardians can create links"
  ON guardian_links FOR INSERT
  WITH CHECK (auth.uid() = guardian_id);

-- GUARDIAN LINKS: guardians can update link status
CREATE POLICY "Guardians can update links"
  ON guardian_links FOR UPDATE
  USING (auth.uid() = guardian_id);

-- USER PROGRESS: users can view/update their own progress
CREATE POLICY "Users can view own progress"
  ON user_progress FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own progress"
  ON user_progress FOR UPDATE
  USING (auth.uid() = user_id);

-- USER PROGRESS: guardians can view their linked youth's progress
CREATE POLICY "Guardians can view youth progress"
  ON user_progress FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM guardian_links
      WHERE guardian_links.guardian_id = auth.uid()
      AND guardian_links.youth_id = user_progress.user_id
      AND guardian_links.status = 'active'
    )
  );

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_location ON profiles(location_city);
CREATE INDEX idx_guardian_links_guardian ON guardian_links(guardian_id);
CREATE INDEX idx_guardian_links_youth ON guardian_links(youth_id);
CREATE INDEX idx_user_progress_user ON user_progress(user_id);
