// DadApp — Gear Exchange Service
// CRUD, search, and claim management for the free gear marketplace
import { supabase } from './supabase';

// Search active gear listings with filters
export async function searchGear({
  category = null,
  condition = null,
  city = null,
  searchText = null,
  limit = 50,
  offset = 0,
} = {}) {
  let query = supabase
    .from('gear_listings')
    .select('*, donor:profiles!gear_listings_donor_id_fkey(id, name, avatar_url)')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (category) query = query.eq('category', category);
  if (condition) query = query.eq('condition', condition);
  if (city) query = query.ilike('city', `%${city}%`);
  if (searchText) {
    query = query.or(`title.ilike.%${searchText}%,description.ilike.%${searchText}%`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

// Get a single listing with donor profile
export async function getGearListing(listingId) {
  const { data, error } = await supabase
    .from('gear_listings')
    .select('*, donor:profiles!gear_listings_donor_id_fkey(id, name, avatar_url, created_at)')
    .eq('id', listingId)
    .single();

  if (error) throw error;
  return data;
}

// Create a new gear listing
export async function createGearListing(donorId, data) {
  const { data: listing, error } = await supabase
    .from('gear_listings')
    .insert({
      donor_id: donorId,
      title: data.title,
      description: data.description,
      category: data.category,
      condition: data.condition,
      city: data.city,
      status: 'active',
    })
    .select()
    .single();

  if (error) throw error;
  return listing;
}

// Update own listing
export async function updateGearListing(listingId, donorId, updates) {
  const { data, error } = await supabase
    .from('gear_listings')
    .update(updates)
    .eq('id', listingId)
    .eq('donor_id', donorId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Soft delete — set status to 'removed'
export async function deleteGearListing(listingId, donorId) {
  const { data, error } = await supabase
    .from('gear_listings')
    .update({ status: 'removed' })
    .eq('id', listingId)
    .eq('donor_id', donorId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Claim a gear listing
export async function claimGear(listingId, claimerId, message) {
  const { data, error } = await supabase
    .from('gear_claims')
    .insert({
      listing_id: listingId,
      claimer_id: claimerId,
      message: message || null,
      status: 'pending',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Donor sees all claims on their listing
export async function getClaimsForListing(listingId, donorId) {
  // First verify ownership
  const { data: listing, error: listingErr } = await supabase
    .from('gear_listings')
    .select('id')
    .eq('id', listingId)
    .eq('donor_id', donorId)
    .single();

  if (listingErr) throw listingErr;

  const { data, error } = await supabase
    .from('gear_claims')
    .select('*, claimer:profiles!gear_claims_claimer_id_fkey(id, name, avatar_url)')
    .eq('listing_id', listingId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

// User sees their own pending claims
export async function getMyClaims(userId) {
  const { data, error } = await supabase
    .from('gear_claims')
    .select('*, listing:gear_listings(id, title, category, condition, city, status)')
    .eq('claimer_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

// Donor approves or rejects a claim
export async function updateClaimStatus(claimId, donorId, status) {
  // Get the claim to find the listing, then verify ownership
  const { data: claim, error: claimErr } = await supabase
    .from('gear_claims')
    .select('listing_id')
    .eq('id', claimId)
    .single();

  if (claimErr) throw claimErr;

  // Verify the donor owns the listing
  const { data: listing, error: listingErr } = await supabase
    .from('gear_listings')
    .select('id')
    .eq('id', claim.listing_id)
    .eq('donor_id', donorId)
    .single();

  if (listingErr) throw new Error('Not authorized to update this claim');

  const { data, error } = await supabase
    .from('gear_claims')
    .update({ status })
    .eq('id', claimId)
    .select()
    .single();

  if (error) throw error;

  // If approved, mark listing as claimed
  if (status === 'approved') {
    await supabase
      .from('gear_listings')
      .update({ status: 'claimed' })
      .eq('id', claim.listing_id);
  }

  return data;
}

// Donor's own listings
export async function getMyListings(donorId) {
  const { data, error } = await supabase
    .from('gear_listings')
    .select('*')
    .eq('donor_id', donorId)
    .neq('status', 'removed')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}
