// DadApp — Sponsorship Service
// Supabase operations for sponsorships, donations, and impact tracking
import { supabase } from './supabase';

/**
 * Get all sponsorships for a sponsor
 * @param {string} sponsorId - The sponsor's user ID
 * @returns {Array} List of sponsorship records
 */
export async function getSponsorships(sponsorId) {
  const { data, error } = await supabase
    .from('sponsorships')
    .select('*')
    .eq('sponsor_id', sponsorId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/**
 * Get aggregate stats for a sponsor
 * @param {string} sponsorId - The sponsor's user ID
 * @returns {Object} { totalDonated, activeSponsorships, kidsImpacted }
 */
export async function getSponsorshipStats(sponsorId) {
  const { data, error } = await supabase
    .from('sponsorships')
    .select('id, amount, status, type, target_type, target_id')
    .eq('sponsor_id', sponsorId);

  if (error) throw error;

  const records = data || [];
  const active = records.filter((s) => s.status === 'active');
  const totalDonated = records
    .filter((s) => s.status === 'active' || s.status === 'completed')
    .reduce((sum, s) => sum + (s.amount || 0), 0);

  // Count unique kids impacted (from gear sponsorships + program sponsorships)
  const kidIds = new Set();
  records.forEach((s) => {
    if (s.target_type === 'gear' || s.target_type === 'program') {
      kidIds.add(s.target_id);
    }
  });

  return {
    totalDonated,
    activeSponsorships: active.length,
    kidsImpacted: kidIds.size,
  };
}

/**
 * Get programs and needs available for sponsorship
 * @returns {Array} Sponsorable items
 */
export async function getSponsorableItems() {
  const { data, error } = await supabase
    .from('sponsorable_items')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/**
 * Record a sponsorship after payment is confirmed
 * @param {string} sponsorId - The sponsor's user ID
 * @param {Object} data - Sponsorship details
 * @param {number} data.amount - Dollar amount
 * @param {string} data.type - 'one-time' or 'monthly'
 * @param {string} data.target_type - 'gear', 'program', or 'general'
 * @param {string|null} data.target_id - ID of the target item (null for general)
 * @param {string|null} data.stripe_session_id - Stripe checkout session ID
 * @param {string|null} data.stripe_subscription_id - Stripe subscription ID (monthly)
 * @returns {Object} Created sponsorship record
 */
export async function createSponsorshipRecord(sponsorId, data) {
  const { data: record, error } = await supabase
    .from('sponsorships')
    .insert({
      sponsor_id: sponsorId,
      amount: data.amount,
      type: data.type,
      target_type: data.target_type,
      target_id: data.target_id || null,
      stripe_session_id: data.stripe_session_id || null,
      stripe_subscription_id: data.stripe_subscription_id || null,
      status: 'active',
    })
    .select()
    .single();

  if (error) throw error;

  // Also create the initial ledger entry
  await supabase.from('sponsorship_ledger').insert({
    sponsorship_id: record.id,
    amount: data.amount,
    type: 'payment',
    description: `${data.type === 'monthly' ? 'Monthly' : 'One-time'} sponsorship — ${data.target_type}`,
  });

  return record;
}

/**
 * Get transaction history for a sponsorship
 * @param {string} sponsorshipId - The sponsorship ID
 * @returns {Array} Ledger entries
 */
export async function getSponsorshipLedger(sponsorshipId) {
  const { data, error } = await supabase
    .from('sponsorship_ledger')
    .select('*')
    .eq('sponsorship_id', sponsorshipId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/**
 * Get aggregate impact stats for the landing page / public view
 * @returns {Object} { totalDonated, kidsHelped, programsFunded }
 */
export async function getPublicImpact() {
  const { data, error } = await supabase
    .from('sponsorships')
    .select('amount, target_type, target_id, status')
    .in('status', ['active', 'completed']);

  if (error) throw error;

  const records = data || [];
  const totalDonated = records.reduce((sum, s) => sum + (s.amount || 0), 0);

  const kidIds = new Set();
  const programIds = new Set();
  records.forEach((s) => {
    if (s.target_type === 'gear') kidIds.add(s.target_id);
    if (s.target_type === 'program') {
      programIds.add(s.target_id);
      kidIds.add(s.target_id); // programs also help kids
    }
  });

  return {
    totalDonated,
    kidsHelped: kidIds.size,
    programsFunded: programIds.size,
  };
}
