// DadApp — Progress Service
// Syncs XP, lessons, badges, streaks to Supabase with AsyncStorage fallback
import { supabase } from './supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LOCAL_PROGRESS_KEY = 'dad_app_progress';
const LOCAL_STREAK_KEY = 'dad_app_streak';

// ─── Supabase-backed progress ───

export async function getProgress(userId) {
  if (!userId) return getLocalProgress();

  try {
    const { data, error } = await supabase
      .from('user_progress')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error) throw error;
    // Cache locally
    await saveLocalProgress(data);
    return data;
  } catch {
    return getLocalProgress();
  }
}

export async function completeLesson(userId, lessonId, xpEarned) {
  if (!userId) return completeLocalLesson(lessonId, xpEarned);

  try {
    // Fetch current progress
    const current = await getProgress(userId);
    if (current.completed_lessons.includes(lessonId)) return current;

    const newLessons = [...current.completed_lessons, lessonId];
    const newXP = current.xp + xpEarned;
    const newLevel = Math.floor(newXP / 200) + 1;

    const { data, error } = await supabase
      .from('user_progress')
      .update({
        completed_lessons: newLessons,
        xp: newXP,
        level: newLevel,
      })
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;

    await updateStreak(userId);
    await saveLocalProgress(data);
    return data;
  } catch {
    return completeLocalLesson(lessonId, xpEarned);
  }
}

export async function updateStreak(userId) {
  if (!userId) return updateLocalStreak();

  try {
    const current = await getProgress(userId);
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

    if (current.last_active_date === today) return current;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    let newStreak = 1;
    if (current.last_active_date === yesterdayStr) {
      newStreak = current.streak_current + 1;
    }

    const newLongest = Math.max(newStreak, current.streak_longest);

    const { data, error } = await supabase
      .from('user_progress')
      .update({
        streak_current: newStreak,
        streak_longest: newLongest,
        last_active_date: today,
      })
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch {
    return updateLocalStreak();
  }
}

// ─── Local fallback (same logic as original storage.js) ───

async function getLocalProgress() {
  try {
    const data = await AsyncStorage.getItem(LOCAL_PROGRESS_KEY);
    return data ? JSON.parse(data) : {
      completed_lessons: [],
      xp: 0,
      level: 1,
      earned_badges: [],
      streak_current: 0,
      streak_longest: 0,
      last_active_date: null,
    };
  } catch {
    return {
      completed_lessons: [],
      xp: 0,
      level: 1,
      earned_badges: [],
      streak_current: 0,
      streak_longest: 0,
      last_active_date: null,
    };
  }
}

async function saveLocalProgress(progress) {
  await AsyncStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(progress));
}

async function completeLocalLesson(lessonId, xpEarned) {
  const progress = await getLocalProgress();
  if (progress.completed_lessons.includes(lessonId)) return progress;

  progress.completed_lessons.push(lessonId);
  progress.xp += xpEarned;
  progress.level = Math.floor(progress.xp / 200) + 1;
  await saveLocalProgress(progress);
  await updateLocalStreak();
  return progress;
}

async function updateLocalStreak() {
  try {
    const data = await AsyncStorage.getItem(LOCAL_STREAK_KEY);
    const streak = data ? JSON.parse(data) : { current: 0, longest: 0, lastActiveDate: null };

    const today = new Date().toDateString();
    if (streak.lastActiveDate === today) return streak;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    if (streak.lastActiveDate === yesterday.toDateString()) {
      streak.current += 1;
    } else {
      streak.current = 1;
    }

    streak.longest = Math.max(streak.current, streak.longest);
    streak.lastActiveDate = today;
    await AsyncStorage.setItem(LOCAL_STREAK_KEY, JSON.stringify(streak));
    return streak;
  } catch {
    return { current: 0, longest: 0, lastActiveDate: null };
  }
}
