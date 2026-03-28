// DadApp — Programs Service
// CRUD and search for the program directory
import { supabase } from './supabase';

// Fetch all categories
export async function getCategories() {
  const { data, error } = await supabase
    .from('program_categories')
    .select('*')
    .order('sort_order');

  if (error) throw error;
  return data || [];
}

// Search programs with filters
export async function searchPrograms({
  category = null,
  city = null,
  cost = null,
  financialAid = null,
  ageRange = null,
  searchText = null,
  limit = 50,
  offset = 0,
} = {}) {
  let query = supabase
    .from('programs')
    .select('*')
    .eq('status', 'active')
    .order('featured', { ascending: false })
    .order('name')
    .range(offset, offset + limit - 1);

  if (category) query = query.eq('category', category);
  if (city) query = query.ilike('location_city', `%${city}%`);
  if (cost) query = query.eq('cost', cost);
  if (financialAid) query = query.eq('financial_aid', true);
  if (ageRange) {
    query = query.lte('age_min', ageRange).gte('age_max', ageRange);
  }
  if (searchText) {
    query = query.or(`name.ilike.%${searchText}%,description.ilike.%${searchText}%`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

// Get single program
export async function getProgram(programId) {
  const { data, error } = await supabase
    .from('programs')
    .select('*, org:profiles!programs_org_id_fkey(id, name, avatar_url)')
    .eq('id', programId)
    .single();

  if (error) throw error;
  return data;
}

// Save/unsave a program (bookmark)
export async function saveProgram(userId, programId) {
  const { data, error } = await supabase
    .from('saved_programs')
    .insert({ user_id: userId, program_id: programId })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function unsaveProgram(userId, programId) {
  const { error } = await supabase
    .from('saved_programs')
    .delete()
    .eq('user_id', userId)
    .eq('program_id', programId);

  if (error) throw error;
}

export async function getSavedPrograms(userId) {
  const { data, error } = await supabase
    .from('saved_programs')
    .select('*, program:programs(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function isProgramSaved(userId, programId) {
  const { data, error } = await supabase
    .from('saved_programs')
    .select('id')
    .eq('user_id', userId)
    .eq('program_id', programId)
    .maybeSingle();

  if (error) throw error;
  return !!data;
}

// Org: create a program listing
export async function createProgram(orgId, programData) {
  const { data, error } = await supabase
    .from('programs')
    .insert({ ...programData, org_id: orgId })
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Org: update a program listing
export async function updateProgram(programId, orgId, updates) {
  const { data, error } = await supabase
    .from('programs')
    .update(updates)
    .eq('id', programId)
    .eq('org_id', orgId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Org: get their own programs
export async function getOrgPrograms(orgId) {
  const { data, error } = await supabase
    .from('programs')
    .select('*')
    .eq('org_id', orgId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}
