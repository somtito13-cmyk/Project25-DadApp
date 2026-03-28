import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { getProfile, getStreak, resetAllData } from '../utils/storage';
import { MERGED_SKILL_TREES as SKILL_TREES, BADGES } from '../data/index';

export default function ProfileScreen({ navigation, onReset }) {
  const [profile, setProfile] = useState(null);
  const [streak, setStreak] = useState({ current: 0, longest: 0 });

  const loadData = useCallback(async () => {
    setProfile(await getProfile());
    setStreak(await getStreak());
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadData);
    return unsubscribe;
  }, [navigation, loadData]);

  if (!profile) return null;

  const totalLessons = SKILL_TREES.reduce((sum, t) => sum + t.lessons.length, 0);
  const completedCount = profile.completedLessons.length;

  // Calculate earned badges
  const earnedBadges = BADGES.filter((badge) => {
    if (badge.id === 'first-lesson') return completedCount > 0;
    if (badge.id === 'budget-boss') {
      const tree = SKILL_TREES.find((t) => t.id === 'financial');
      return tree.lessons.every((l) => profile.completedLessons.includes(l.id));
    }
    if (badge.id === 'handy-man') {
      const tree = SKILL_TREES.find((t) => t.id === 'fixit');
      return tree.lessons.every((l) => profile.completedLessons.includes(l.id));
    }
    if (badge.id === 'adulting-pro') {
      const tree = SKILL_TREES.find((t) => t.id === 'adulting');
      return tree.lessons.every((l) => profile.completedLessons.includes(l.id));
    }
    if (badge.id === 'week-streak') return streak.longest >= 7;
    if (badge.requiredXP > 0) return profile.xp >= badge.requiredXP;
    return false;
  });

  const handleReset = () => {
    Alert.alert(
      'Reset All Data?',
      'This will erase all your progress, XP, and badges. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset Everything',
          style: 'destructive',
          onPress: async () => {
            await resetAllData();
            if (onReset) onReset();
          },
        },
      ]
    );
  };

  // Determine title based on level
  const getTitle = () => {
    if (profile.level >= 10) return 'OG Dad';
    if (profile.level >= 7) return 'Craftsman';
    if (profile.level >= 4) return 'Journeyman';
    return 'Apprentice';
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(profile.name || '?')[0].toUpperCase()}
            </Text>
          </View>
          <Text style={styles.name}>{profile.name || 'Champ'}</Text>
          <View style={styles.titleBadge}>
            <Text style={styles.titleText}>{getTitle()}</Text>
          </View>
          <Text style={styles.lifeStage}>
            {profile.lifeStage
              ? profile.lifeStage.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
              : ''}
            {profile.age ? ` · Age ${profile.age}` : ''}
          </Text>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{profile.xp}</Text>
            <Text style={styles.statLabel}>Total XP</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>Lv {profile.level}</Text>
            <Text style={styles.statLabel}>Level</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{streak.current}</Text>
            <Text style={styles.statLabel}>Current Streak</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{streak.longest}</Text>
            <Text style={styles.statLabel}>Best Streak</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{completedCount}</Text>
            <Text style={styles.statLabel}>Lessons Done</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{earnedBadges.length}</Text>
            <Text style={styles.statLabel}>Badges</Text>
          </View>
        </View>

        {/* Progress by Tree */}
        <Text style={styles.sectionTitle}>Skill Progress</Text>
        {SKILL_TREES.map((tree) => {
          const completed = tree.lessons.filter((l) =>
            profile.completedLessons.includes(l.id)
          ).length;
          const pct = Math.round((completed / tree.lessons.length) * 100);

          return (
            <View key={tree.id} style={styles.progressRow}>
              <View style={[styles.progressIcon, { backgroundColor: tree.color + '20' }]}>
                <Ionicons name={tree.icon} size={20} color={tree.color} />
              </View>
              <View style={styles.progressInfo}>
                <View style={styles.progressLabelRow}>
                  <Text style={styles.progressName}>{tree.title}</Text>
                  <Text style={styles.progressPct}>{pct}%</Text>
                </View>
                <View style={styles.progressBarBg}>
                  <View
                    style={[
                      styles.progressBarFill,
                      { width: `${pct}%`, backgroundColor: tree.color },
                    ]}
                  />
                </View>
              </View>
            </View>
          );
        })}

        {/* Badges */}
        <Text style={styles.sectionTitle}>Badges</Text>
        <View style={styles.badgeGrid}>
          {BADGES.map((badge) => {
            const earned = earnedBadges.some((b) => b.id === badge.id);
            return (
              <View
                key={badge.id}
                style={[styles.badgeCard, !earned && styles.badgeCardLocked]}
              >
                <Ionicons
                  name={badge.icon}
                  size={28}
                  color={earned ? COLORS.amber : COLORS.textMuted}
                />
                <Text style={[styles.badgeName, !earned && styles.badgeNameLocked]}>
                  {badge.title}
                </Text>
                <Text style={styles.badgeDesc}>{badge.description}</Text>
                {!earned && (
                  <Ionicons
                    name="lock-closed"
                    size={12}
                    color={COLORS.textMuted}
                    style={styles.lockIcon}
                  />
                )}
              </View>
            );
          })}
        </View>

        {/* Reset */}
        <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
          <Ionicons name="trash-outline" size={18} color={COLORS.red} />
          <Text style={styles.resetText}>Reset All Progress</Text>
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
  profileHeader: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  avatarText: {
    color: '#fff',
    fontSize: FONTS.sizes.xxl,
    fontWeight: FONTS.weights.bold,
  },
  name: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
  },
  titleBadge: {
    backgroundColor: COLORS.amber + '20',
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
    marginTop: SPACING.xs,
  },
  titleText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.amber,
  },
  lifeStage: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  statBox: {
    width: '31%',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statNumber: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
  },
  statLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
    gap: SPACING.md,
  },
  progressIcon: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressInfo: {
    flex: 1,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  progressName: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text,
    fontWeight: FONTS.weights.medium,
  },
  progressPct: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
  },
  progressBarBg: {
    height: 6,
    backgroundColor: COLORS.bgElevated,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  badgeCard: {
    width: '48%',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.amber + '30',
    position: 'relative',
  },
  badgeCardLocked: {
    opacity: 0.5,
    borderColor: COLORS.border,
  },
  badgeName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
  badgeNameLocked: {
    color: COLORS.textMuted,
  },
  badgeDesc: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 2,
  },
  lockIcon: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.red + '40',
    marginTop: SPACING.md,
  },
  resetText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.red,
    fontWeight: FONTS.weights.medium,
  },
});
