import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { getProfile } from '../utils/storage';
import { MERGED_SKILL_TREES as SKILL_TREES } from '../data/index';

export default function SkillTreeScreen({ route, navigation }) {
  const { treeId } = route.params;
  const tree = SKILL_TREES.find((t) => t.id === treeId);
  const [profile, setProfile] = useState(null);

  const loadProfile = useCallback(async () => {
    setProfile(await getProfile());
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadProfile);
    return unsubscribe;
  }, [navigation, loadProfile]);

  if (!tree || !profile) return null;

  const completedCount = tree.lessons.filter((l) =>
    profile.completedLessons.includes(l.id)
  ).length;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={[styles.headerBanner, { backgroundColor: tree.color + '15' }]}>
          <Ionicons name={tree.icon} size={40} color={tree.color} />
          <Text style={styles.headerTitle}>{tree.title}</Text>
          <Text style={styles.headerDesc}>{tree.description}</Text>
          <View style={styles.headerProgress}>
            <View style={styles.progressBg}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${(completedCount / tree.lessons.length) * 100}%`,
                    backgroundColor: tree.color,
                  },
                ]}
              />
            </View>
            <Text style={styles.progressLabel}>
              {completedCount}/{tree.lessons.length} completed
            </Text>
          </View>
        </View>

        {/* Lessons */}
        {tree.lessons.map((lesson, index) => {
          const isCompleted = profile.completedLessons.includes(lesson.id);

          return (
            <TouchableOpacity
              key={lesson.id}
              style={styles.lessonCard}
              onPress={() =>
                navigation.navigate('Lesson', { treeId: tree.id, lessonId: lesson.id })
              }
              activeOpacity={0.7}
            >
              {/* Connector line */}
              {index < tree.lessons.length - 1 && <View style={styles.connector} />}

              <View
                style={[
                  styles.lessonNumber,
                  isCompleted && { backgroundColor: tree.color },
                ]}
              >
                {isCompleted ? (
                  <Ionicons name="checkmark" size={18} color="#fff" />
                ) : (
                  <Text style={styles.lessonNumberText}>{index + 1}</Text>
                )}
              </View>

              <View style={styles.lessonInfo}>
                <Text style={[styles.lessonTitle, isCompleted && styles.lessonTitleDone]}>
                  {lesson.title}
                </Text>
                <Text style={styles.lessonSubtitle}>{lesson.subtitle}</Text>
                <View style={styles.lessonMeta}>
                  <Ionicons name="time-outline" size={14} color={COLORS.textMuted} />
                  <Text style={styles.lessonMetaText}>{lesson.duration}</Text>
                  <Ionicons name="flash-outline" size={14} color={COLORS.amber} />
                  <Text style={[styles.lessonMetaText, { color: COLORS.amber }]}>
                    +{lesson.xp} XP
                  </Text>
                </View>
              </View>

              <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
            </TouchableOpacity>
          );
        })}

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
  headerBanner: {
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  headerTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    marginTop: SPACING.sm,
  },
  headerDesc: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  headerProgress: {
    width: '100%',
    marginTop: SPACING.md,
  },
  progressBg: {
    height: 6,
    backgroundColor: COLORS.bgElevated,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
  lessonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.md,
    position: 'relative',
  },
  connector: {
    position: 'absolute',
    left: 34,
    top: 56,
    width: 2,
    height: 24,
    backgroundColor: COLORS.border,
  },
  lessonNumber: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lessonNumberText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.bold,
    color: COLORS.textSecondary,
  },
  lessonInfo: {
    flex: 1,
  },
  lessonTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  lessonTitleDone: {
    color: COLORS.textSecondary,
  },
  lessonSubtitle: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  lessonMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: SPACING.xs,
  },
  lessonMetaText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginRight: SPACING.sm,
  },
});
