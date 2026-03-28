-- DadApp — Layer 5: Notifications, Admin, Mentorship Schema
-- Paste into Supabase SQL Editor AFTER layers 0-4

-- ============================================================
-- PROFILES ADDITIONS
-- ============================================================

-- Expo push token for push notifications
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS expo_push_token TEXT;

-- Admin flag
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT FALSE;

-- Suspended flag (for moderation)
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN DEFAULT FALSE;

-- ============================================================
-- MENTOR ENDORSEMENTS
-- ============================================================

CREATE TABLE mentor_endorsements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  youth_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  skill TEXT NOT NULL,
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),

  -- One endorsement per skill per mentor-youth pair
  UNIQUE (mentor_id, youth_id, skill)
);

-- Indexes
CREATE INDEX idx_mentor_endorsements_mentor ON mentor_endorsements(mentor_id);
CREATE INDEX idx_mentor_endorsements_youth ON mentor_endorsements(youth_id);
CREATE INDEX idx_mentor_endorsements_skill ON mentor_endorsements(skill);

-- RLS
ALTER TABLE mentor_endorsements ENABLE ROW LEVEL SECURITY;

-- Mentors can create endorsements
CREATE POLICY "Mentors can insert endorsements"
  ON mentor_endorsements FOR INSERT
  WITH CHECK (auth.uid() = mentor_id);

-- Mentors can update their own endorsements
CREATE POLICY "Mentors can update own endorsements"
  ON mentor_endorsements FOR UPDATE
  USING (auth.uid() = mentor_id);

-- Mentors can delete their own endorsements
CREATE POLICY "Mentors can delete own endorsements"
  ON mentor_endorsements FOR DELETE
  USING (auth.uid() = mentor_id);

-- Anyone authenticated can view endorsements
CREATE POLICY "Authenticated users can view endorsements"
  ON mentor_endorsements FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- ============================================================
-- SESSION LOGS (mentor-youth session tracking)
-- ============================================================

CREATE TABLE session_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  youth_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  skills_covered TEXT[] DEFAULT '{}',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_session_logs_mentor ON session_logs(mentor_id);
CREATE INDEX idx_session_logs_youth ON session_logs(youth_id);
CREATE INDEX idx_session_logs_date ON session_logs(date DESC);

-- RLS
ALTER TABLE session_logs ENABLE ROW LEVEL SECURITY;

-- Mentors can log sessions
CREATE POLICY "Mentors can insert session logs"
  ON session_logs FOR INSERT
  WITH CHECK (auth.uid() = mentor_id);

-- Mentors can update their own session logs
CREATE POLICY "Mentors can update own session logs"
  ON session_logs FOR UPDATE
  USING (auth.uid() = mentor_id);

-- Mentors can delete their own session logs
CREATE POLICY "Mentors can delete own session logs"
  ON session_logs FOR DELETE
  USING (auth.uid() = mentor_id);

-- Mentor and youth can both view their session logs
CREATE POLICY "Participants can view session logs"
  ON session_logs FOR SELECT
  USING (auth.uid() = mentor_id OR auth.uid() = youth_id);

-- Admins can view all session logs
CREATE POLICY "Admins can view all session logs"
  ON session_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.is_admin = TRUE
    )
  );

-- ============================================================
-- NOTIFICATIONS LOG
-- ============================================================

CREATE TABLE notifications_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  data JSONB DEFAULT '{}',
  sent_at TIMESTAMPTZ DEFAULT now(),
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_notifications_log_user ON notifications_log(user_id);
CREATE INDEX idx_notifications_log_unread ON notifications_log(user_id) WHERE read_at IS NULL;
CREATE INDEX idx_notifications_log_sent ON notifications_log(sent_at DESC);

-- RLS
ALTER TABLE notifications_log ENABLE ROW LEVEL SECURITY;

-- Users can only see their own notifications
CREATE POLICY "Users can view own notifications"
  ON notifications_log FOR SELECT
  USING (auth.uid() = user_id);

-- Users can mark their own notifications as read
CREATE POLICY "Users can update own notifications"
  ON notifications_log FOR UPDATE
  USING (auth.uid() = user_id);

-- Service role / triggers insert notifications (no user INSERT policy needed)
-- Server-side (Netlify functions with service role key) handles inserts

-- Admins can view all notifications for moderation
CREATE POLICY "Admins can view all notifications"
  ON notifications_log FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.is_admin = TRUE
    )
  );

-- ============================================================
-- MESSAGE REPORTS (for moderation)
-- ============================================================

CREATE TABLE IF NOT EXISTS message_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reported_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  message_id UUID,
  message_content TEXT,
  reason TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'resolved', 'dismissed')),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_message_reports_status ON message_reports(status);
CREATE INDEX idx_message_reports_reporter ON message_reports(reporter_id);
CREATE INDEX idx_message_reports_reported ON message_reports(reported_user_id);
CREATE INDEX idx_message_reports_created ON message_reports(created_at DESC);

-- RLS
ALTER TABLE message_reports ENABLE ROW LEVEL SECURITY;

-- Users can create reports
CREATE POLICY "Users can create reports"
  ON message_reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_id);

-- Users can see their own reports
CREATE POLICY "Users can view own reports"
  ON message_reports FOR SELECT
  USING (auth.uid() = reporter_id);

-- Admins can view all reports
CREATE POLICY "Admins can view all reports"
  ON message_reports FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.is_admin = TRUE
    )
  );

-- Admins can update reports (resolve/dismiss)
CREATE POLICY "Admins can update reports"
  ON message_reports FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.is_admin = TRUE
    )
  );

-- ============================================================
-- ADMIN POLICIES FOR PROFILES
-- ============================================================

-- Admins can view all profiles (for the Users tab)
CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles AS p
      WHERE p.id = auth.uid()
        AND p.is_admin = TRUE
    )
  );

-- Admins can update profiles (suspend, toggle admin)
CREATE POLICY "Admins can update any profile"
  ON profiles FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles AS p
      WHERE p.id = auth.uid()
        AND p.is_admin = TRUE
    )
  );

-- ============================================================
-- INDEX ON PUSH TOKEN (for lookups in send-push function)
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_profiles_push_token
  ON profiles(id) WHERE expo_push_token IS NOT NULL;
