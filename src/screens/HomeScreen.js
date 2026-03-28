import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { getProfile, getStreak, getTipIndex, incrementTipIndex } from '../utils/storage';
import { MERGED_SKILL_TREES as SKILL_TREES, DAILY_TIPS } from '../data/index';

export default function HomeScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [streak, setStreak] = useState({ current: 0 });
  const [tip, setTip] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    const p = await getProfile();
    const s = await getStreak();
    const tipIdx = await getTipIndex();
    setProfile(p);
    setStreak(s);
    setTip(DAILY_TIPS[tipIdx % DAILY_TIPS.length]);
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadData);
    return unsubscribe;
  }, [navigation, loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    const nextIdx = await incrementTipIndex(DAILY_TIPS.length);
    setTip(DAILY_TIPS[nextIdx]);
    await loadData();
    setRefreshing(false);
  };

  if (!profile) return null;

  const completedCount = profile.completedLessons.length;
  const totalLessons = SKILL_TREES.reduce((sum, t) => sum + t.lessons.length, 0);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>
              What's up, {profile.name || 'champ'} 👊
            </Text>
            <Text style={styles.subGreeting}>Let's learn something today.</Text>
          </View>
          <TouchableOpacity
            style={styles.profileBadge}
            onPress={() => navigation.navigate('Profile')}
          >
            <Text style={styles.profileInitial}>
              {(profile.name || '?')[0].toUpperCase()}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Ionicons name="flash" size={20} color={COLORS.amber} />
            <Text style={styles.statValue}>{profile.xp}</Text>
            <Text style={styles.statLabel}>XP</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="flame" size={20} color={COLORS.orange} />
            <Text style={styles.statValue}>{streak.current}</Text>
            <Text style={styles.statLabel}>Day Streak</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="checkmark-done" size={20} color={COLORS.green} />
            <Text style={styles.statValue}>{completedCount}/{totalLessons}</Text>
            <Text style={styles.statLabel}>Lessons</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="ribbon" size={20} color={COLORS.indigo} />
            <Text style={styles.statValue}>Lv {profile.level}</Text>
            <Text style={styles.statLabel}>Level</Text>
          </View>
        </View>

        {/* XP Progress Bar */}
        <View style={styles.xpContainer}>
          <View style={styles.xpBarBg}>
            <View
              style={[
                styles.xpBarFill,
                { width: `${Math.min(((profile.xp % 200) / 200) * 100, 100)}%` },
              ]}
            />
          </View>
          <Text style={styles.xpText}>
            {200 - (profile.xp % 200)} XP to Level {profile.level + 1}
          </Text>
        </View>

        {/* Dad Tip of the Day */}
        <View style={styles.tipCard}>
          <View style={styles.tipHeader}>
            <Ionicons name="bulb" size={20} color={COLORS.amber} />
            <Text style={styles.tipTitle}>Dad Tip of the Day</Text>
          </View>
          <Text style={styles.tipText}>{tip}</Text>
          <Text style={styles.tipPull}>Pull down to refresh</Text>
        </View>

        {/* Skill Trees */}
        <Text style={styles.sectionTitle}>Skill Trees</Text>
        {SKILL_TREES.map((tree) => {
          const completed = tree.lessons.filter((l) =>
            profile.completedLessons.includes(l.id)
          ).length;
          const progress = tree.lessons.length > 0 ? completed / tree.lessons.length : 0;

          return (
            <TouchableOpacity
              key={tree.id}
              style={styles.treeCard}
              onPress={() => navigation.navigate('SkillTree', { treeId: tree.id })}
              activeOpacity={0.7}
            >
              <View style={[styles.treeIconWrap, { backgroundColor: tree.color + '20' }]}>
                <Ionicons name={tree.icon} size={28} color={tree.color} />
              </View>
              <View style={styles.treeInfo}>
                <Text style={styles.treeTitle}>{tree.title}</Text>
                <Text style={styles.treeDesc}>{tree.description}</Text>
                <View style={styles.treeProgressBg}>
                  <View
                    style={[
                      styles.treeProgressFill,
                      { width: `${progress * 100}%`, backgroundColor: tree.color },
                    ]}
                  />
                </View>
                <Text style={styles.treeProgressText}>
                  {completed}/{tree.lessons.length} lessons
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
            </TouchableOpacity>
          );
        })}

        {/* Emergency Mode Button */}
        <TouchableOpacity
          style={styles.emergencyButton}
          onPress={() => navigation.navigate('Emergency')}
          activeOpacity={0.8}
        >
          <Ionicons name="warning" size={24} color="#fff" />
          <View>
            <Text style={styles.emergencyTitle}>Emergency Mode</Text>
            <Text style={styles.emergencySubtitle}>Need help right now? Tap here.</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#fff" />
        </TouchableOpacity>

        <View style={{ height: SPACING.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scroll: {
    padding: SPACING.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  greeting: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
  },
  subGreeting: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  profileBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInitial: {
    color: '#fff',
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.sm + 2,
    alignItems: 'center',
    gap: 2,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statValue: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
  },
  statLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
  },
  xpContainer: {
    marginBottom: SPACING.lg,
  },
  xpBarBg: {
    height: 6,
    backgroundColor: COLORS.xpBarBg,
    borderRadius: 3,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  xpBarFill: {
    height: '100%',
    backgroundColor: COLORS.xpBar,
    borderRadius: 3,
  },
  xpText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
    textAlign: 'right',
  },
  tipCard: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.amber + '30',
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  tipTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.amber,
  },
  tipText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
    lineHeight: 24,
  },
  tipPull: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginTop: SPACING.sm,
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  treeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.md,
  },
  treeIconWrap: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  treeInfo: {
    flex: 1,
  },
  treeTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  treeDesc: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  treeProgressBg: {
    height: 4,
    backgroundColor: COLORS.bgElevated,
    borderRadius: 2,
    overflow: 'hidden',
  },
  treeProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
  treeProgressText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  emergencyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.red,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginTop: SPACING.md,
    gap: SPACING.md,
  },
  emergencyTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: '#fff',
  },
  emergencySubtitle: {
    fontSize: FONTS.sizes.xs,
    color: '#ffffff99',
  },
});
