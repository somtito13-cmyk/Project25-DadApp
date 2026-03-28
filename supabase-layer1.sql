-- DadApp — Layer 1: Program Directory Schema
-- Paste this into Supabase SQL Editor AFTER layer 0 schema

-- ============================================================
-- PROGRAM CATEGORIES (seed data)
-- ============================================================

CREATE TABLE program_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0
);

INSERT INTO program_categories (name, icon, color, sort_order) VALUES
  ('Sports', 'football-outline', '#EF4444', 1),
  ('Outdoor', 'leaf-outline', '#10B981', 2),
  ('Trades', 'construct-outline', '#F59E0B', 3),
  ('Mentorship', 'people-outline', '#6366F1', 4),
  ('Academic', 'school-outline', '#3B82F6', 5),
  ('Arts', 'color-palette-outline', '#EC4899', 6),
  ('Life Skills', 'bulb-outline', '#8B5CF6', 7),
  ('Other', 'ellipsis-horizontal-outline', '#64748B', 8);

-- ============================================================
-- PROGRAMS
-- ============================================================

CREATE TYPE program_cost AS ENUM ('free', 'low', 'paid');
CREATE TYPE program_status AS ENUM ('active', 'inactive', 'pending');

CREATE TABLE programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  age_min INTEGER DEFAULT 0,
  age_max INTEGER DEFAULT 25,
  cost program_cost DEFAULT 'free',
  cost_amount DECIMAL(10,2),
  financial_aid BOOLEAN DEFAULT FALSE,
  location_city TEXT,
  location_address TEXT,
  location_lat DOUBLE PRECISION,
  location_lng DOUBLE PRECISION,
  schedule TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  website_url TEXT,
  image_url TEXT,
  status program_status DEFAULT 'active',
  featured BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER programs_updated_at
  BEFORE UPDATE ON programs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- SAVED PROGRAMS (bookmarks)
-- ============================================================

CREATE TABLE saved_programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  program_id UUID NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, program_id)
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE program_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_programs ENABLE ROW LEVEL SECURITY;

-- Categories: readable by everyone
CREATE POLICY "Categories are public" ON program_categories FOR SELECT USING (true);

-- Programs: readable by everyone, writable by the org owner or admin
CREATE POLICY "Programs are public" ON programs FOR SELECT USING (true);

CREATE POLICY "Orgs can insert programs"
  ON programs FOR INSERT
  WITH CHECK (auth.uid() = org_id);

CREATE POLICY "Orgs can update own programs"
  ON programs FOR UPDATE
  USING (auth.uid() = org_id);

CREATE POLICY "Orgs can delete own programs"
  ON programs FOR DELETE
  USING (auth.uid() = org_id);

-- Saved programs: users manage their own bookmarks
CREATE POLICY "Users can view saved programs"
  ON saved_programs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can save programs"
  ON saved_programs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unsave programs"
  ON saved_programs FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_programs_category ON programs(category);
CREATE INDEX idx_programs_city ON programs(location_city);
CREATE INDEX idx_programs_cost ON programs(cost);
CREATE INDEX idx_programs_status ON programs(status);
CREATE INDEX idx_programs_age ON programs(age_min, age_max);
CREATE INDEX idx_saved_programs_user ON saved_programs(user_id);

-- ============================================================
-- SEED DATA: Olympia, WA Area Programs
-- ============================================================

INSERT INTO programs (name, description, category, age_min, age_max, cost, financial_aid, location_city, location_address, schedule, contact_phone, website_url, status) VALUES

-- SPORTS
('Olympia Parks & Rec Youth Sports', 'Basketball, soccer, baseball, and flag football leagues for youth. Seasonal registration with scholarships available for qualifying families.', 'Sports', 5, 18, 'low', true, 'Olympia', '222 Columbia St NW, Olympia, WA 98501', 'Seasonal — Fall, Winter, Spring', '(360) 753-8380', 'https://www.olympiawa.gov/parks', 'active'),

('South Sound YMCA Youth Sports', 'Year-round youth sports including swimming, basketball, soccer, martial arts, and gymnastics. Financial assistance available through Y membership.', 'Sports', 4, 18, 'low', true, 'Olympia', '510 Franklin St SE, Olympia, WA 98501', 'Year-round', '(360) 753-6576', 'https://www.southsoundymca.org', 'active'),

('Thurston County Little League', 'Baseball and softball for boys and girls ages 4-16. Spring season with fall ball options. No child turned away for inability to pay.', 'Sports', 4, 16, 'low', true, 'Lacey', 'Various fields, Lacey/Olympia area', 'Spring: Feb-June, Fall: Sep-Nov', NULL, 'https://www.thurstoncountyll.com', 'active'),

('Capital City FC Youth Soccer', 'Competitive and recreational soccer programs. Teams from U6 to U19. Scholarships available.', 'Sports', 5, 19, 'low', true, 'Olympia', 'Regional Athletic Complex, Olympia, WA', 'Aug-Nov (Fall), Feb-May (Spring)', NULL, NULL, 'active'),

-- OUTDOOR
('WDFW Youth Hunting Education', 'Free hunter education courses required for all first-time hunters in Washington. Covers firearms safety, wildlife conservation, and outdoor ethics.', 'Outdoor', 10, 18, 'free', false, 'Olympia', 'Various locations, Thurston County', 'Multiple sessions year-round', '(360) 902-2515', 'https://wdfw.wa.gov/hunting/education', 'active'),

('WDFW Free Fishing Weekend', 'Annual free fishing days where no license is required. Great introduction to fishing for youth. Loaner rods available at some locations.', 'Outdoor', 0, 25, 'free', false, 'Statewide', 'Various lakes and rivers', 'June (Free Fishing Weekend)', '(360) 902-2700', 'https://wdfw.wa.gov/fishing', 'active'),

('Kicking Bear Foundation', 'Faith-based outdoor mentorship pairing youth with adult mentors for hunting, fishing, and outdoor activities. One-year commitment with monthly activities.', 'Outdoor', 10, 18, 'free', false, 'Regional', 'Various locations, WA & OR', 'Monthly outings, year-round', NULL, 'https://www.kickingbear.org', 'active'),

('Pass It On Outdoor Mentors', 'Pairs youth with vetted adult mentors for hunting, fishing, and shooting sports. Background-checked volunteers, structured program with parental involvement.', 'Outdoor', 10, 17, 'free', false, 'Regional', 'Various locations, Pacific NW', 'Year-round, mentor-scheduled', NULL, 'https://www.passitonoutdoormentors.org', 'active'),

-- TRADES
('South Puget Sound Community College — Youth Trades', 'Intro to welding, automotive, carpentry, and manufacturing for high school students. Dual credit available. Financial aid for qualifying students.', 'Trades', 16, 20, 'low', true, 'Olympia', '2011 Mottman Rd SW, Olympia, WA 98512', 'Fall & Spring quarters', '(360) 596-5200', 'https://spscc.edu', 'active'),

('Habitat for Humanity — Youth Build', 'Hands-on construction experience building homes for families in need. Learn framing, roofing, painting, and teamwork. Great resume builder.', 'Trades', 16, 24, 'free', false, 'Olympia', 'Various build sites, Thurston County', 'Saturdays, seasonal builds', '(360) 956-3456', 'https://www.sshfh.org', 'active'),

-- MENTORSHIP
('Boys & Girls Club of Thurston County', 'After-school and summer programs including homework help, STEM activities, sports, arts, and leadership development. Sliding scale fees.', 'Mentorship', 6, 18, 'low', true, 'Olympia', '407 11th Ave SE, Olympia, WA 98501', 'After school & summer, M-F', '(360) 956-0755', 'https://www.bgctc.org', 'active'),

('Big Brothers Big Sisters of Southwest Washington', 'One-to-one mentorship matching youth with adult mentors. Community-based and school-based programs. Free for families.', 'Mentorship', 6, 18, 'free', false, 'Olympia', '600 SW 10th St, Corvallis, OR 97333', 'Ongoing — mentor matched year-round', NULL, 'https://www.bfriendbig.org', 'active'),

('Camp Fire — Thurston County', 'Youth development programs focused on outdoor education, leadership, and community service. Camperships available for summer programs.', 'Mentorship', 5, 18, 'low', true, 'Olympia', 'Various locations', 'Year-round programs', NULL, 'https://campfireusa.org', 'active'),

-- ACADEMIC
('Thurston County 4-H', 'Youth development through hands-on projects: animal science, gardening, robotics, cooking, sewing, woodworking, and public speaking. Enrollment fee waived on request.', 'Academic', 5, 19, 'free', true, 'Thurston County', 'WSU Extension, 3054 Carpenter Rd SE, Olympia, WA', 'Year-round, project-based', '(360) 867-2153', 'https://extension.wsu.edu/thurston/4-h/', 'active'),

('Hands On Children Museum — Teen Programs', 'STEM workshops, maker space access, and volunteer opportunities for teens. Free community days monthly.', 'Academic', 13, 18, 'low', true, 'Olympia', '414 Jefferson St NE, Olympia, WA 98501', 'Workshops monthly, open daily', '(360) 956-0818', 'https://www.hocm.org', 'active'),

-- LIFE SKILLS
('Junior Achievement of Washington', 'Financial literacy, work readiness, and entrepreneurship programs delivered in schools. Teaches budgeting, career planning, and business basics.', 'Life Skills', 8, 18, 'free', false, 'Olympia', 'Delivered in local schools', 'During school year', NULL, 'https://www.jawashington.org', 'active'),

('Olympia Food Co-op — Teen Cooking Classes', 'Monthly cooking workshops teaching nutrition, meal prep, and kitchen skills. Free for teens. All ingredients provided.', 'Life Skills', 13, 19, 'free', false, 'Olympia', '921 Rogers St NW, Olympia, WA 98502', 'Monthly, Saturdays', '(360) 754-7666', 'https://www.olympiafood.coop', 'active'),

-- ARTS
('Olympia Film Society — Youth Programs', 'Filmmaking workshops for teens covering camera work, editing, storytelling, and screening events. Equipment provided.', 'Arts', 13, 19, 'low', true, 'Olympia', '107 Capitol Way N, Olympia, WA 98501', 'Workshops monthly', '(360) 754-6670', 'https://www.olympiafilmsociety.org', 'active'),

('Harlequin Productions — Youth Theater', 'Acting classes and youth productions for ages 8-18. Performance opportunities, stage crew roles, and improv workshops.', 'Arts', 8, 18, 'low', true, 'Olympia', '202 4th Ave E, Olympia, WA 98501', 'Fall, Winter, Spring sessions', '(360) 786-0151', 'https://www.harlequinproductions.org', 'active');
