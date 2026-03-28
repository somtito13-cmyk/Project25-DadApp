-- DadApp — Layer 2: Messaging + Mentor Matching Schema
-- Paste into Supabase SQL Editor AFTER layer 0 and layer 1 schemas

-- ============================================================
-- MENTOR PROFILES
-- ============================================================

CREATE TYPE background_check_status AS ENUM ('none', 'pending', 'passed', 'failed');

CREATE TABLE mentor_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  skills TEXT[] DEFAULT '{}',
  bio TEXT DEFAULT '',
  availability JSONB DEFAULT '{"weekdays": false, "weekends": true, "evenings": true}'::jsonb,
  location_radius_miles INTEGER DEFAULT 25,
  background_check_status background_check_status DEFAULT 'none',
  background_check_id TEXT,
  background_check_completed_at TIMESTAMPTZ,
  verified_at TIMESTAMPTZ,
  rating_avg DECIMAL(3,2) DEFAULT 0,
  rating_count INTEGER DEFAULT 0,
  session_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER mentor_profiles_updated_at
  BEFORE UPDATE ON mentor_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Auto-create mentor profile when a user signs up as mentor role
CREATE OR REPLACE FUNCTION handle_mentor_profile()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.role = 'mentor' AND NOT EXISTS (
    SELECT 1 FROM mentor_profiles WHERE user_id = NEW.id
  ) THEN
    INSERT INTO mentor_profiles (user_id, skills, bio)
    VALUES (NEW.id, NEW.interests, '');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_profile_role_mentor
  AFTER INSERT OR UPDATE OF role ON profiles
  FOR EACH ROW
  WHEN (NEW.role = 'mentor')
  EXECUTE FUNCTION handle_mentor_profile();

-- ============================================================
-- MENTOR REQUESTS (connection flow)
-- ============================================================

CREATE TYPE mentor_request_status AS ENUM (
  'pending_guardian', 'pending_mentor', 'active', 'declined', 'completed', 'cancelled'
);

CREATE TABLE mentor_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  youth_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  mentor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  guardian_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  status mentor_request_status NOT NULL DEFAULT 'pending_guardian',
  message TEXT DEFAULT '',
  guardian_responded_at TIMESTAMPTZ,
  mentor_responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER mentor_requests_updated_at
  BEFORE UPDATE ON mentor_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- CONVERSATIONS
-- ============================================================

CREATE TYPE conversation_type AS ENUM ('mentor_session', 'guardian_thread', 'org_thread', 'general');

CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type conversation_type NOT NULL DEFAULT 'general',
  title TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER conversations_updated_at
  BEFORE UPDATE ON conversations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- CONVERSATION MEMBERS
-- ============================================================

CREATE TYPE member_role AS ENUM ('participant', 'moderator', 'observer');

CREATE TABLE conversation_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role member_role NOT NULL DEFAULT 'participant',
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  last_read_at TIMESTAMPTZ,
  UNIQUE(conversation_id, user_id)
);

-- ============================================================
-- MESSAGES
-- ============================================================

CREATE TYPE message_type AS ENUM ('text', 'image', 'system');

CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  message_type message_type DEFAULT 'text',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  edited_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ
);

-- ============================================================
-- MESSAGE REPORTS (safety)
-- ============================================================

CREATE TYPE report_status AS ENUM ('pending', 'reviewed', 'resolved', 'dismissed');

CREATE TABLE message_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  status report_status DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE mentor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE mentor_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_reports ENABLE ROW LEVEL SECURITY;

-- MENTOR PROFILES: public read for passed background checks, owner can update
CREATE POLICY "Verified mentors are discoverable"
  ON mentor_profiles FOR SELECT
  USING (background_check_status = 'passed' OR user_id = auth.uid());

CREATE POLICY "Mentors can update own profile"
  ON mentor_profiles FOR UPDATE
  USING (user_id = auth.uid());

-- MENTOR REQUESTS: involved parties can view
CREATE POLICY "Request participants can view"
  ON mentor_requests FOR SELECT
  USING (
    auth.uid() = youth_id OR
    auth.uid() = mentor_id OR
    auth.uid() = guardian_id
  );

CREATE POLICY "Youth can create requests"
  ON mentor_requests FOR INSERT
  WITH CHECK (auth.uid() = youth_id);

CREATE POLICY "Guardians and mentors can update requests"
  ON mentor_requests FOR UPDATE
  USING (
    auth.uid() = guardian_id OR
    auth.uid() = mentor_id
  );

-- CONVERSATIONS: members only
CREATE POLICY "Members can view conversations"
  ON conversations FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM conversation_members
      WHERE conversation_members.conversation_id = conversations.id
      AND conversation_members.user_id = auth.uid()
    )
  );

-- CONVERSATION MEMBERS: members can see other members in their conversations
CREATE POLICY "Members can view conversation members"
  ON conversation_members FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM conversation_members cm
      WHERE cm.conversation_id = conversation_members.conversation_id
      AND cm.user_id = auth.uid()
    )
  );

CREATE POLICY "Members can update own membership"
  ON conversation_members FOR UPDATE
  USING (user_id = auth.uid());

-- MESSAGES: members of the conversation can read/send
CREATE POLICY "Members can read messages"
  ON messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM conversation_members
      WHERE conversation_members.conversation_id = messages.conversation_id
      AND conversation_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Members can send messages"
  ON messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM conversation_members
      WHERE conversation_members.conversation_id = messages.conversation_id
      AND conversation_members.user_id = auth.uid()
      AND conversation_members.role IN ('participant', 'moderator')
    )
  );

-- MESSAGE REPORTS: anyone in the conversation can report
CREATE POLICY "Members can report messages"
  ON message_reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Reporters can view own reports"
  ON message_reports FOR SELECT
  USING (reporter_id = auth.uid());

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_mentor_profiles_user ON mentor_profiles(user_id);
CREATE INDEX idx_mentor_profiles_bgcheck ON mentor_profiles(background_check_status);
CREATE INDEX idx_mentor_requests_youth ON mentor_requests(youth_id);
CREATE INDEX idx_mentor_requests_mentor ON mentor_requests(mentor_id);
CREATE INDEX idx_mentor_requests_guardian ON mentor_requests(guardian_id);
CREATE INDEX idx_mentor_requests_status ON mentor_requests(status);
CREATE INDEX idx_conversation_members_user ON conversation_members(user_id);
CREATE INDEX idx_conversation_members_conv ON conversation_members(conversation_id);
CREATE INDEX idx_messages_conversation ON messages(conversation_id);
CREATE INDEX idx_messages_created ON messages(conversation_id, created_at DESC);
CREATE INDEX idx_message_reports_message ON message_reports(message_id);

-- ============================================================
-- REALTIME: Enable for messages table
-- ============================================================

ALTER PUBLICATION supabase_realtime ADD TABLE messages;
