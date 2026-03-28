// DadApp — Ride Network Service
// Search, create, manage rides, requests, tracking, and realtime subscriptions
import { supabase } from './supabase';

// Search open rides with filters
export async function searchRides({
  city = null,
  eventType = null,
  date = null,
  limit = 50,
  offset = 0,
} = {}) {
  let query = supabase
    .from('rides')
    .select('*, driver:profiles!rides_driver_id_fkey(id, name, avatar_url, background_checked)')
    .in('status', ['open', 'full'])
    .order('departure_time', { ascending: true })
    .range(offset, offset + limit - 1);

  if (city) query = query.ilike('pickup_city', `%${city}%`);
  if (eventType) query = query.eq('event_type', eventType);
  if (date) {
    // Filter rides on a specific date (start of day to end of day)
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);
    query = query
      .gte('departure_time', dayStart.toISOString())
      .lte('departure_time', dayEnd.toISOString());
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

// Get a single ride with driver profile and approved riders
export async function getRide(rideId) {
  const { data, error } = await supabase
    .from('rides')
    .select('*, driver:profiles!rides_driver_id_fkey(id, name, avatar_url, background_checked, created_at)')
    .eq('id', rideId)
    .single();

  if (error) throw error;

  // Also fetch approved riders
  const { data: riders, error: ridersErr } = await supabase
    .from('ride_requests')
    .select('*, rider:profiles!ride_requests_rider_id_fkey(id, name, avatar_url)')
    .eq('ride_id', rideId)
    .eq('status', 'approved');

  if (ridersErr) throw ridersErr;

  return { ...data, riders: riders || [] };
}

// Create a new ride offering
export async function createRide(driverId, data) {
  const { data: ride, error } = await supabase
    .from('rides')
    .insert({
      driver_id: driverId,
      event_type: data.eventType,
      pickup_address: data.pickupAddress,
      pickup_city: data.pickupCity,
      dropoff_address: data.dropoffAddress,
      dropoff_city: data.dropoffCity,
      departure_time: data.departureTime,
      seats_available: data.seatsAvailable,
      notes: data.notes || null,
      status: 'open',
    })
    .select()
    .single();

  if (error) throw error;
  return ride;
}

// Request to join a ride (rider + optional guardian)
export async function requestRide(rideId, riderId, guardianId, message) {
  const { data, error } = await supabase
    .from('ride_requests')
    .insert({
      ride_id: rideId,
      rider_id: riderId,
      guardian_id: guardianId || null,
      message: message || null,
      status: 'pending',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Driver sees requests for their ride
export async function getRideRequests(rideId, driverId) {
  // Verify ownership
  const { data: ride, error: rideErr } = await supabase
    .from('rides')
    .select('id')
    .eq('id', rideId)
    .eq('driver_id', driverId)
    .single();

  if (rideErr) throw rideErr;

  const { data, error } = await supabase
    .from('ride_requests')
    .select('*, rider:profiles!ride_requests_rider_id_fkey(id, name, avatar_url)')
    .eq('ride_id', rideId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

// Driver approves or declines a ride request
export async function updateRideRequest(requestId, driverId, status) {
  // Get the request to find the ride, then verify ownership
  const { data: request, error: reqErr } = await supabase
    .from('ride_requests')
    .select('ride_id')
    .eq('id', requestId)
    .single();

  if (reqErr) throw reqErr;

  // Verify the driver owns the ride
  const { data: ride, error: rideErr } = await supabase
    .from('rides')
    .select('id, seats_available')
    .eq('id', request.ride_id)
    .eq('driver_id', driverId)
    .single();

  if (rideErr) throw new Error('Not authorized to update this request');

  const { data, error } = await supabase
    .from('ride_requests')
    .update({ status })
    .eq('id', requestId)
    .select()
    .single();

  if (error) throw error;

  // If approved, check if ride is now full
  if (status === 'approved') {
    const { data: approvedCount } = await supabase
      .from('ride_requests')
      .select('id', { count: 'exact', head: true })
      .eq('ride_id', request.ride_id)
      .eq('status', 'approved');

    // Update ride status to 'full' if seats are filled
    if (approvedCount && approvedCount.length >= ride.seats_available) {
      await supabase
        .from('rides')
        .update({ status: 'full' })
        .eq('id', request.ride_id);
    }
  }

  return data;
}

// Get rides the user is involved in (as driver or rider)
export async function getMyRides(userId) {
  // Rides I'm driving
  const { data: driving, error: drivingErr } = await supabase
    .from('rides')
    .select('*, driver:profiles!rides_driver_id_fkey(id, name, avatar_url)')
    .eq('driver_id', userId)
    .neq('status', 'cancelled')
    .order('departure_time', { ascending: false });

  if (drivingErr) throw drivingErr;

  // Rides I'm riding in (approved requests)
  const { data: ridingRequests, error: ridingErr } = await supabase
    .from('ride_requests')
    .select('ride_id, status, ride:rides(*, driver:profiles!rides_driver_id_fkey(id, name, avatar_url))')
    .eq('rider_id', userId)
    .in('status', ['pending', 'approved'])
    .order('created_at', { ascending: false });

  if (ridingErr) throw ridingErr;

  const riding = (ridingRequests || [])
    .filter((r) => r.ride)
    .map((r) => ({ ...r.ride, request_status: r.status }));

  return {
    driving: driving || [],
    riding,
  };
}

// Update ride status (start, complete, cancel)
export async function updateRideStatus(rideId, driverId, status) {
  const updates = { status };
  if (status === 'in_progress') updates.started_at = new Date().toISOString();
  if (status === 'completed') updates.completed_at = new Date().toISOString();

  const { data, error } = await supabase
    .from('rides')
    .update(updates)
    .eq('id', rideId)
    .eq('driver_id', driverId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Add a GPS tracking point for an active ride
export async function addTrackingPoint(rideId, lat, lng) {
  const { data, error } = await supabase
    .from('ride_tracking')
    .insert({
      ride_id: rideId,
      lat,
      lng,
      recorded_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Get all GPS tracking points for a ride
export async function getTrackingPoints(rideId) {
  const { data, error } = await supabase
    .from('ride_tracking')
    .select('*')
    .eq('ride_id', rideId)
    .order('recorded_at', { ascending: true });

  if (error) throw error;
  return data || [];
}

// Subscribe to real-time ride status changes
export function subscribeToRide(rideId, callback) {
  const channel = supabase
    .channel(`ride-${rideId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'rides',
        filter: `id=eq.${rideId}`,
      },
      (payload) => callback(payload)
    )
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'ride_tracking',
        filter: `ride_id=eq.${rideId}`,
      },
      (payload) => callback(payload)
    )
    .subscribe();

  return channel;
}
