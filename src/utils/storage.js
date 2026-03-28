// Persistent storage for user progress, XP, streaks, and completed lessons
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  PROFILE: 'dad_app_profile',
  PROGRESS: 'dad_app_progress',
  STREAK: 'dad_app_streak',
  TIP_INDEX: 'dad_app_tip_index',
  ONBOARDED: 'dad_app_onboarded',
};

// Default profile
const DEFAULT_PROFILE = {
  name: '',
  age: '',
  lifeStage: '',
  interests: [],
  xp: 0,
  level: 1,
  completedLessons: [],
  earnedBadges: [],
};

// Default streak
const DEFAULT_STREAK = {
  current: 0,
  longest: 0,
  lastActiveDate: null,
};

export async function getProfile() {
  try {
    const data = await AsyncStorage.getItem(KEYS.PROFILE);
    return data ? JSON.parse(data) : { ...DEFAULT_PROFILE };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export async function saveProfile(profile) {
  await AsyncStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
}

export async function completeLesson(lessonId, xpEarned) {
  const profile = await getProfile();

  if (profile.completedLessons.includes(lessonId)) {
    return profile; // Already completed
  }

  profile.completedLessons.push(lessonId);
  profile.xp += xpEarned;
  profile.level = Math.floor(profile.xp / 200) + 1;

  await saveProfile(profile);
  await updateStreak();

  return profile;
}

export async function getStreak() {
  try {
    const data = await AsyncStorage.getItem(KEYS.STREAK);
    return data ? JSON.parse(data) : { ...DEFAULT_STREAK };
  } catch {
    return { ...DEFAULT_STREAK };
  }
}

export async function updateStreak() {
  const streak = await getStreak();
  const today = new Date().toDateString();

  if (streak.lastActiveDate === today) {
    return streak; // Already active today
  }

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  if (streak.lastActiveDate === yesterday.toDateString()) {
    streak.current += 1;
  } else {
    streak.current = 1;
  }

  streak.longest = Math.max(streak.current, streak.longest);
  streak.lastActiveDate = today;

  await AsyncStorage.setItem(KEYS.STREAK, JSON.stringify(streak));
  return streak;
}

export async function getOnboarded() {
  try {
    const data = await AsyncStorage.getItem(KEYS.ONBOARDED);
    return data === 'true';
  } catch {
    return false;
  }
}

export async function setOnboarded() {
  await AsyncStorage.setItem(KEYS.ONBOARDED, 'true');
}

export async function getTipIndex() {
  try {
    const data = await AsyncStorage.getItem(KEYS.TIP_INDEX);
    return data ? parseInt(data, 10) : 0;
  } catch {
    return 0;
  }
}

export async function incrementTipIndex(totalTips) {
  const current = await getTipIndex();
  const next = (current + 1) % totalTips;
  await AsyncStorage.setItem(KEYS.TIP_INDEX, next.toString());
  return next;
}

export async function resetAllData() {
  await AsyncStorage.multiRemove(Object.values(KEYS));
}
