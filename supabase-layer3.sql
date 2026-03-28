-- DadApp — Layer 3: Gear Exchange + Sponsorship Schema
-- Paste into Supabase SQL Editor AFTER layer 0, 1, and 2 schemas

-- ============================================================
-- GEAR LISTINGS
-- ============================================================

CREATE TYPE gear_category AS ENUM ('sports', 'outdoor', 'tools', 'clothing', 'school', 'other');
CREATE TYPE gear_condition AS ENUM ('new', 'good', 'fair');
CREATE TYPE gear_listing_status AS ENUM ('available', 'claimed', 'completed', 'removed');

CREATE TABLE gear_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  category gear_category NOT NULL DEFAULT 'other',
  condition gear_condition NOT NULL DEFAULT 'good',
  images TEXT[] DEFAULT '{}',
  location_city TEXT,
  location_lat DOUBLE PRECISION,
  location_lng DOUBLE PRECISION,
  status gear_listing_status DEFAULT 'available',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER gear_listings_updated_at
  BEFORE UPDATE ON gear_listings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- GEAR CLAIMS
-- ============================================================

CREATE TYPE gear_claim_status AS ENUM ('pending', 'approved', 'completed', 'cancelled', 'rejected');

CREATE TABLE gear_claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES gear_listings(id) ON DELETE CASCADE,
  claimer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  guardian_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  status gear_claim_status DEFAULT 'pending',
  message TEXT DEFAULT '',
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(listing_id, claimer_id)
);

-- ============================================================
-- SPONSORSHIPS
-- ============================================================

CREATE TYPE sponsorship_type AS ENUM ('individual', 'corporate');
CREATE TYPE sponsorship_frequency AS ENUM ('one_time', 'monthly', 'quarterly', 'annual');
CREATE TYPE sponsorship_target AS ENUM ('general', 'program', 'youth', 'gear');
CREATE TYPE sponsorship_status AS ENUM ('active', 'paused', 'cancelled', 'completed');

CREATE TABLE sponsorships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sponsor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type sponsorship_type DEFAULT 'individual',
  amount_cents INTEGER NOT NULL,
  frequency sponsorship_frequency DEFAULT 'one_time',
  target_type sponsorship_target DEFAULT 'general',
  target_id UUID,
  status sponsorship_status DEFAULT 'active',
  stripe_checkout_session_id TEXT,
  stripe_subscription_id TEXT,
  stripe_customer_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER sponsorships_updated_at
  BEFORE UPDATE ON sponsorships
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- SPONSORSHIP LEDGER (transaction history)
-- ============================================================

CREATE TABLE sponsorship_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sponsorship_id UUID NOT NULL REFERENCES sponsorships(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL,
  description TEXT DEFAULT '',
  stripe_payment_intent_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE gear_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE gear_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE sponsorships ENABLE ROW LEVEL SECURITY;
ALTER TABLE sponsorship_ledger ENABLE ROW LEVEL SECURITY;

-- GEAR LISTINGS: public read for available items, donor manages own
CREATE POLICY "Available gear is public"
  ON gear_listings FOR SELECT
  USING (status = 'available' OR donor_id = auth.uid());

CREATE POLICY "Users can create gear listings"
  ON gear_listings FOR INSERT
  WITH CHECK (auth.uid() = donor_id);

CREATE POLICY "Donors can update own listings"
  ON gear_listings FOR UPDATE
  USING (auth.uid() = donor_id);

-- GEAR CLAIMS: donor sees claims on their items, claimer sees own claims
CREATE POLICY "Donors see claims on their gear"
  ON gear_claims FOR SELECT
  USING (
    claimer_id = auth.uid() OR
    guardian_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM gear_listings
      WHERE gear_listings.id = gear_claims.listing_id
      AND gear_listings.donor_id = auth.uid()
    )
  );

CREATE POLICY "Users can create claims"
  ON gear_claims FOR INSERT
  WITH CHECK (auth.uid() = claimer_id);

CREATE POLICY "Donors can update claims on their gear"
  ON gear_claims FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM gear_listings
      WHERE gear_listings.id = gear_claims.listing_id
      AND gear_listings.donor_id = auth.uid()
    )
  );

-- SPONSORSHIPS: sponsors see own, public aggregate stats available via function
CREATE POLICY "Sponsors see own sponsorships"
  ON sponsorships FOR SELECT
  USING (sponsor_id = auth.uid());

CREATE POLICY "Sponsors can create sponsorships"
  ON sponsorships FOR INSERT
  WITH CHECK (sponsor_id = auth.uid());

CREATE POLICY "Sponsors can update own sponsorships"
  ON sponsorships FOR UPDATE
  USING (sponsor_id = auth.uid());

-- SPONSORSHIP LEDGER: sponsors see own ledger entries
CREATE POLICY "Sponsors see own ledger"
  ON sponsorship_ledger FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM sponsorships
      WHERE sponsorships.id = sponsorship_ledger.sponsorship_id
      AND sponsorships.sponsor_id = auth.uid()
    )
  );

-- ============================================================
-- PUBLIC IMPACT STATS (no auth required)
-- ============================================================

CREATE OR REPLACE FUNCTION get_public_impact()
RETURNS JSON AS $$
  SELECT json_build_object(
    'total_donated_cents', COALESCE(SUM(sl.amount_cents), 0),
    'total_sponsors', COUNT(DISTINCT s.sponsor_id),
    'active_sponsorships', COUNT(DISTINCT s.id) FILTER (WHERE s.status = 'active'),
    'gear_donated', (SELECT COUNT(*) FROM gear_listings WHERE status IN ('claimed', 'completed')),
    'gear_available', (SELECT COUNT(*) FROM gear_listings WHERE status = 'available')
  )
  FROM sponsorships s
  LEFT JOIN sponsorship_ledger sl ON sl.sponsorship_id = s.id;
$$ LANGUAGE sql SECURITY DEFINER;

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_gear_listings_donor ON gear_listings(donor_id);
CREATE INDEX idx_gear_listings_category ON gear_listings(category);
CREATE INDEX idx_gear_listings_status ON gear_listings(status);
CREATE INDEX idx_gear_listings_city ON gear_listings(location_city);
CREATE INDEX idx_gear_claims_listing ON gear_claims(listing_id);
CREATE INDEX idx_gear_claims_claimer ON gear_claims(claimer_id);
CREATE INDEX idx_sponsorships_sponsor ON sponsorships(sponsor_id);
CREATE INDEX idx_sponsorships_status ON sponsorships(status);
CREATE INDEX idx_sponsorship_ledger_sponsorship ON sponsorship_ledger(sponsorship_id);
