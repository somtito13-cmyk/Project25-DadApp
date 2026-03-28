-- DadApp — Layer 4: Ride Network + Location Schema
-- Paste into Supabase SQL Editor AFTER layers 0-3

-- ============================================================
-- RIDES
-- ============================================================

CREATE TYPE ride_event_type AS ENUM ('practice', 'game', 'mentor_session', 'program', 'other');
CREATE TYPE ride_status AS ENUM ('open', 'full', 'in_progress', 'completed', 'cancelled');

CREATE TABLE rides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  event_type ride_event_type NOT NULL DEFAULT 'other',
  event_id UUID,
  title TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  pickup_address TEXT NOT NULL,
  pickup_city TEXT,
  pickup_lat DOUBLE PRECISION,
  pickup_lng DOUBLE PRECISION,
  dropoff_address TEXT NOT NULL,
  dropoff_city TEXT,
  dropoff_lat DOUBLE PRECISION,
  dropoff_lng DOUBLE PRECISION,
  scheduled_at TIMESTAMPTZ NOT NULL,
  seats_available INTEGER NOT NULL DEFAULT 3,
  seats_filled INTEGER DEFAULT 0,
  status ride_status DEFAULT 'open',
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER rides_updated_at
  BEFORE UPDATE ON rides
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- RIDE REQUESTS
-- ============================================================

CREATE TYPE ride_request_status AS ENUM ('pending_guardian', 'pending_driver', 'approved', 'declined', 'cancelled');

CREATE TABLE ride_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ride_id UUID NOT NULL REFERENCES rides(id) ON DELETE CASCADE,
  rider_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  guardian_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  status ride_request_status DEFAULT 'pending_guardian',
  message TEXT DEFAULT '',
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(ride_id, rider_id)
);

-- ============================================================
-- RIDE TRACKING (real-time GPS)
-- ============================================================

CREATE TABLE ride_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ride_id UUID NOT NULL REFERENCES rides(id) ON DELETE CASCADE,
  location_lat DOUBLE PRECISION NOT NULL,
  location_lng DOUBLE PRECISION NOT NULL,
  location_city TEXT,
  recorded_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE rides ENABLE ROW LEVEL SECURITY;
ALTER TABLE ride_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE ride_tracking ENABLE ROW LEVEL SECURITY;

-- RIDES: open rides are public, participants see all their rides
CREATE POLICY "Open rides are discoverable"
  ON rides FOR SELECT
  USING (
    status = 'open' OR
    driver_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM ride_requests
      WHERE ride_requests.ride_id = rides.id
      AND ride_requests.rider_id = auth.uid()
      AND ride_requests.status = 'approved'
    ) OR
    EXISTS (
      SELECT 1 FROM ride_requests
      WHERE ride_requests.ride_id = rides.id
      AND ride_requests.guardian_id = auth.uid()
    )
  );

CREATE POLICY "Users can create rides"
  ON rides FOR INSERT
  WITH CHECK (auth.uid() = driver_id);

CREATE POLICY "Drivers can update own rides"
  ON rides FOR UPDATE
  USING (auth.uid() = driver_id);

-- RIDE REQUESTS: involved parties can view
CREATE POLICY "Ride request participants can view"
  ON ride_requests FOR SELECT
  USING (
    rider_id = auth.uid() OR
    guardian_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM rides
      WHERE rides.id = ride_requests.ride_id
      AND rides.driver_id = auth.uid()
    )
  );

CREATE POLICY "Users can create ride requests"
  ON ride_requests FOR INSERT
  WITH CHECK (auth.uid() = rider_id);

CREATE POLICY "Drivers and guardians can update ride requests"
  ON ride_requests FOR UPDATE
  USING (
    guardian_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM rides
      WHERE rides.id = ride_requests.ride_id
      AND rides.driver_id = auth.uid()
    )
  );

-- RIDE TRACKING: driver writes, all ride participants read
CREATE POLICY "Ride participants can view tracking"
  ON ride_tracking FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM rides
      WHERE rides.id = ride_tracking.ride_id
      AND (
        rides.driver_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM ride_requests
          WHERE ride_requests.ride_id = rides.id
          AND (ride_requests.rider_id = auth.uid() OR ride_requests.guardian_id = auth.uid())
          AND ride_requests.status = 'approved'
        )
      )
    )
  );

CREATE POLICY "Drivers can add tracking points"
  ON ride_tracking FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM rides
      WHERE rides.id = ride_tracking.ride_id
      AND rides.driver_id = auth.uid()
      AND rides.status = 'in_progress'
    )
  );

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_rides_driver ON rides(driver_id);
CREATE INDEX idx_rides_status ON rides(status);
CREATE INDEX idx_rides_scheduled ON rides(scheduled_at);
CREATE INDEX idx_rides_pickup_city ON rides(pickup_city);
CREATE INDEX idx_ride_requests_ride ON ride_requests(ride_id);
CREATE INDEX idx_ride_requests_rider ON ride_requests(rider_id);
CREATE INDEX idx_ride_requests_guardian ON ride_requests(guardian_id);
CREATE INDEX idx_ride_tracking_ride ON ride_tracking(ride_id);
CREATE INDEX idx_ride_tracking_time ON ride_tracking(ride_id, recorded_at DESC);

-- ============================================================
-- REALTIME: Enable for ride tracking and ride status
-- ============================================================

ALTER PUBLICATION supabase_realtime ADD TABLE ride_tracking;
ALTER PUBLICATION supabase_realtime ADD TABLE rides;
