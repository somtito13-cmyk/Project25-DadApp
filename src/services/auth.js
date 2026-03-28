// DadApp — Auth Service
// Handles signup, login, logout, and session management
import { supabase } from './supabase';

export async function signUp({ email, password, role, name, age, lifeStage, interests }) {
  // Create auth user
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
  });

  if (authError) throw authError;

  // Update profile with role and onboarding data
  if (authData.user) {
    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        role,
        name,
        age: age ? parseInt(age, 10) : null,
        life_stage: lifeStage || null,
        interests: interests || [],
      })
      .eq('id', authData.user.id);

    if (profileError) throw profileError;
  }

  return authData;
}

export async function signIn({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  return session;
}

export async function getUser() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  return user;
}

export function onAuthStateChange(callback) {
  const { data: { subscription } } = supabase.auth.onAuthStateChange(
    (event, session) => {
      callback(event, session);
    }
  );
  return subscription;
}
