// DadApp — Profile Service
// Reads/writes profile data to Supabase, falls back to AsyncStorage when offline
import { supabase } from './supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LOCAL_PROFILE_KEY = 'dad_app_profile';

// Fetch profile from Supabase
export async function getProfile(userId) {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) throw error;
    return data;
  } catch {
    // Fallback to local storage
    return getLocalProfile();
  }
}

// Update profile in Supabase
export async function updateProfile(userId, updates) {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;

    // Also cache locally
    await saveLocalProfile(data);
    return data;
  } catch {
    // Save locally as fallback
    const local = await getLocalProfile();
    const merged = { ...local, ...updates };
    await saveLocalProfile(merged);
    return merged;
  }
}

// Upload avatar
export async function uploadAvatar(userId, uri) {
  const fileName = `${userId}/avatar.jpg`;
  const response = await fetch(uri);
  const blob = await response.blob();

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(fileName, blob, { upsert: true });

  if (uploadError) throw uploadError;

  const { data: { publicUrl } } = supabase.storage
    .from('avatars')
    .getPublicUrl(fileName);

  await updateProfile(userId, { avatar_url: publicUrl });
  return publicUrl;
}

// Guardian links
export async function getGuardianLinks(userId, role) {
  const column = role === 'guardian' ? 'guardian_id' : 'youth_id';

  const { data, error } = await supabase
    .from('guardian_links')
    .select(`
      *,
      guardian:profiles!guardian_links_guardian_id_fkey(id, name, avatar_url),
      youth:profiles!guardian_links_youth_id_fkey(id, name, avatar_url, age)
    `)
    .eq(column, userId);

  if (error) throw error;
  return data || [];
}

export async function createGuardianLink(guardianId, youthId) {
  const { data, error } = await supabase
    .from('guardian_links')
    .insert({ guardian_id: guardianId, youth_id: youthId, status: 'pending' })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function approveGuardianLink(linkId, guardianId) {
  const { data, error } = await supabase
    .from('guardian_links')
    .update({ status: 'active', approved_at: new Date().toISOString() })
    .eq('id', linkId)
    .eq('guardian_id', guardianId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Local fallback helpers
async function getLocalProfile() {
  try {
    const data = await AsyncStorage.getItem(LOCAL_PROFILE_KEY);
    return data ? JSON.parse(data) : {
      name: '',
      age: null,
      role: 'kid',
      life_stage: null,
      interests: [],
      bio: '',
      avatar_url: null,
    };
  } catch {
    return null;
  }
}

async function saveLocalProfile(profile) {
  await AsyncStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(profile));
}
