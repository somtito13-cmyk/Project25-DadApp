// DadApp — Auth Context
// Provides user, session, role, and auth state to the entire app
import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../services/supabase';
import { onAuthStateChange } from '../services/auth';
import { getProfile } from '../services/profile';
import { getProgress } from '../services/progress';

const AuthContext = createContext({
  user: null,
  session: null,
  profile: null,
  progress: null,
  role: null,
  isAuthenticated: false,
  isLoading: true,
  refreshProfile: async () => {},
  refreshProgress: async () => {},
});

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [progress, setProgress] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load profile and progress data
  const loadUserData = async (userId) => {
    if (!userId) {
      setProfile(null);
      setProgress(null);
      return;
    }

    try {
      const [profileData, progressData] = await Promise.all([
        getProfile(userId),
        getProgress(userId),
      ]);
      setProfile(profileData);
      setProgress(progressData);
    } catch (err) {
      console.warn('Failed to load user data:', err);
    }
  };

  const refreshProfile = async () => {
    if (user?.id) {
      const data = await getProfile(user.id);
      setProfile(data);
    }
  };

  const refreshProgress = async () => {
    if (user?.id) {
      const data = await getProgress(user.id);
      setProgress(data);
    }
  };

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        loadUserData(s.user.id).then(() => setIsLoading(false));
      } else {
        setIsLoading(false);
      }
    });

    // Listen for auth changes
    const subscription = onAuthStateChange((event, s) => {
      setSession(s);
      setUser(s?.user ?? null);

      if (event === 'SIGNED_IN' && s?.user) {
        loadUserData(s.user.id);
      } else if (event === 'SIGNED_OUT') {
        setProfile(null);
        setProgress(null);
      }
    });

    return () => subscription?.unsubscribe();
  }, []);

  const value = {
    user,
    session,
    profile,
    progress,
    role: profile?.role || null,
    isAuthenticated: !!session,
    isLoading,
    refreshProfile,
    refreshProgress,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
