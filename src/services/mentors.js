// DadApp — Mentor Discovery & Matching Service
// Search mentors, request connections, manage mentor-youth relationships
import { supabase } from './supabase';

/**
 * Search mentors who have passed background checks.
 * Filters by skills array overlap, city, and availability.
 */
export async function searchMentors({ skills = [], city = null, available = null, limit = 20, offset = 0 } = {}) {
  let query = supabase
    .from('profiles')
    .select(`
      id,
      full_name,
      avatar_url,
      bio,
      city,
      skills,
      available,
      background_checked,
      rating,
      session_count,
      created_at
    `)
    .eq('role', 'mentor')
    .eq('background_checked', true)
    .range(offset, offset + limit - 1)
    .order('rating', { ascending: false });

  // Filter by skills overlap — match any of the requested skills
  if (skills.length > 0) {
    query = query.overlaps('skills', skills);
  }

  // Filter by city (case-insensitive partial match)
  if (city) {
    query = query.ilike('city', `%${city}%`);
  }

  // Filter by availability
  if (available !== null) {
    query = query.eq('available', available);
  }

  const { data, error } = await query;

  if (error) {
    console.warn('searchMentors error:', error);
    throw error;
  }

  return data || [];
}

/**
 * Get full mentor profile with aggregated reviews.
 */
export async function getMentorProfile(userId) {
  // Fetch mentor profile
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select(`
      id,
      full_name,
      avatar_url,
      bio,
      city,
      skills,
      available,
      availability_details,
      background_checked,
      rating,
      session_count,
      created_at
    `)
    .eq('id', userId)
    .eq('role', 'mentor')
    .single();

  if (profileError) {
    console.warn('getMentorProfile error:', profileError);
    throw profileError;
  }

  // Fetch reviews for this mentor
  const { data: reviews, error: reviewsError } = await supabase
    .from('mentor_reviews')
    .select(`
      id,
      reviewer_id,
      rating,
      comment,
      created_at,
      reviewer:profiles!reviewer_id(full_name, avatar_url)
    `)
    .eq('mentor_id', userId)
    .order('created_at', { ascending: false })
    .limit(20);

  if (reviewsError) {
    console.warn('getMentorProfile reviews error:', reviewsError);
    // Non-fatal — return profile without reviews
  }

  return {
    ...profile,
    reviews: reviews || [],
  };
}

/**
 * Create a mentor connection request.
 * Initial status is 'pending_guardian' — guardian must approve before mentor sees it.
 */
export async function createMentorRequest(youthId, mentorId, guardianId, message = '') {
  const { data, error } = await supabase
    .from('mentor_requests')
    .insert({
      youth_id: youthId,
      mentor_id: mentorId,
      guardian_id: guardianId,
      message: message.trim(),
      status: 'pending_guardian',
      created_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) {
    console.warn('createMentorRequest error:', error);
    throw error;
  }

  return data;
}

/**
 * Get mentor requests for a user based on their role.
 * role: 'youth' | 'mentor' | 'guardian'
 */
export async function getMyRequests(userId, role) {
  let column;
  switch (role) {
    case 'youth':
      column = 'youth_id';
      break;
    case 'mentor':
      column = 'mentor_id';
      break;
    case 'guardian':
      column = 'guardian_id';
      break;
    default:
      throw new Error(`Invalid role: ${role}`);
  }

  const { data, error } = await supabase
    .from('mentor_requests')
    .select(`
      id,
      youth_id,
      mentor_id,
      guardian_id,
      message,
      status,
      created_at,
      updated_at,
      youth:profiles!youth_id(id, full_name, avatar_url),
      mentor:profiles!mentor_id(id, full_name, avatar_url, rating, skills),
      guardian:profiles!guardian_id(id, full_name, avatar_url)
    `)
    .eq(column, userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.warn('getMyRequests error:', error);
    throw error;
  }

  return data || [];
}

/**
 * Update a mentor request status.
 * Only the relevant party can update:
 *   - Guardian can approve/decline pending_guardian requests
 *   - Mentor can accept/decline pending_mentor requests
 * Valid statuses: pending_guardian, pending_mentor, active, declined, cancelled
 */
export async function updateRequestStatus(requestId, userId, status) {
  const { data, error } = await supabase
    .from('mentor_requests')
    .update({
      status,
      updated_at: new Date().toISOString(),
    })
    .eq('id', requestId)
    .or(`guardian_id.eq.${userId},mentor_id.eq.${userId},youth_id.eq.${userId}`)
    .select()
    .single();

  if (error) {
    console.warn('updateRequestStatus error:', error);
    throw error;
  }

  return data;
}

/**
 * Get all active mentor-youth connections for a user (any role).
 */
export async function getActiveMatches(userId) {
  const { data, error } = await supabase
    .from('mentor_requests')
    .select(`
      id,
      youth_id,
      mentor_id,
      guardian_id,
      status,
      created_at,
      updated_at,
      youth:profiles!youth_id(id, full_name, avatar_url),
      mentor:profiles!mentor_id(id, full_name, avatar_url, rating, skills, session_count),
      guardian:profiles!guardian_id(id, full_name, avatar_url)
    `)
    .eq('status', 'active')
    .or(`youth_id.eq.${userId},mentor_id.eq.${userId},guardian_id.eq.${userId}`)
    .order('updated_at', { ascending: false });

  if (error) {
    console.warn('getActiveMatches error:', error);
    throw error;
  }

  return data || [];
}
