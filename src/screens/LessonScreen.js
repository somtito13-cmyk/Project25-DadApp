import React, { useState, useEffect } from 'react';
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
import { getProfile, completeLesson } from '../utils/storage';
import { MERGED_SKILL_TREES as SKILL_TREES } from '../data/index';

export default function LessonScreen({ route, navigation }) {
  const { treeId, lessonId } = route.params;
  const tree = SKILL_TREES.find((t) => t.id === treeId);
  const lesson = tree?.lessons.find((l) => l.id === lessonId);
  const [isCompleted, setIsCompleted] = useState(false);
  const [showChallenge, setShowChallenge] = useState(false);

  useEffect(() => {
    (async () => {
      const profile = await getProfile();
      setIsCompleted(profile.completedLessons.includes(lessonId));
    })();
  }, [lessonId]);

  if (!tree || !lesson) return null;

  const { content } = lesson;

  const handleComplete = async () => {
    if (isCompleted) return;
    const updatedProfile = await completeLesson(lessonId, lesson.xp);
    setIsCompleted(true);
    Alert.alert(
      '💪 Lesson Complete!',
      `+${lesson.xp} XP earned!\nTotal XP: ${updatedProfile.xp} | Level ${updatedProfile.level}`,
      [
        { text: 'Back to Lessons', onPress: () => navigation.goBack() },
        { text: 'Stay Here', style: 'cancel' },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.iconWrap, { backgroundColor: tree.color + '20' }]}>
            <Ionicons name={tree.icon} size={28} color={tree.color} />
          </View>
          <Text style={styles.title}>{lesson.title}</Text>
          <Text style={styles.subtitle}>{lesson.subtitle}</Text>
          <View style={styles.metaRow}>
            <View style={styles.metaChip}>
              <Ionicons name="time-outline" size={14} color={COLORS.textSecondary} />
              <Text style={styles.metaText}>{lesson.duration}</Text>
            </View>
            <View style={styles.metaChip}>
              <Ionicons name="flash" size={14} color={COLORS.amber} />
              <Text style={[styles.metaText, { color: COLORS.amber }]}>+{lesson.xp} XP</Text>
            </View>
            {isCompleted && (
              <View style={[styles.metaChip, { backgroundColor: COLORS.green + '20' }]}>
                <Ionicons name="checkmark-circle" size={14} color={COLORS.green} />
                <Text style={[styles.metaText, { color: COLORS.green }]}>Completed</Text>
              </View>
            )}
          </View>
        </View>

        {/* Intro */}
        <View style={styles.section}>
          <Text style={styles.introText}>{content.intro}</Text>
        </View>

        {/* Steps */}
        {content.steps.map((step, index) => (
          <View key={index} style={styles.stepCard}>
            <View style={[styles.stepBadge, { backgroundColor: tree.color }]}>
              <Text style={styles.stepBadgeText}>{index + 1}</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>{step.title}</Text>
              <Text style={styles.stepDetail}>{step.detail}</Text>
            </View>
          </View>
        ))}

        {/* Pro Tip */}
        <View style={styles.tipCard}>
          <View style={styles.tipHeader}>
            <Ionicons name="bulb" size={18} color={COLORS.amber} />
            <Text style={styles.tipLabel}>Pro Tip</Text>
          </View>
          <Text style={styles.tipText}>{content.tip}</Text>
        </View>

        {/* Challenge */}
        <TouchableOpacity
          style={styles.challengeCard}
          onPress={() => setShowChallenge(!showChallenge)}
          activeOpacity={0.8}
        >
          <View style={styles.challengeHeader}>
            <Ionicons name="trophy" size={20} color={COLORS.indigo} />
            <Text style={styles.challengeLabel}>Your Challenge</Text>
            <Ionicons
              name={showChallenge ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={COLORS.textMuted}
            />
          </View>
          {showChallenge && (
            <Text style={styles.challengeText}>{content.challenge}</Text>
          )}
        </TouchableOpacity>

        {/* Complete Button */}
        <TouchableOpacity
          style={[styles.completeButton, isCompleted && styles.completeButtonDone]}
          onPress={handleComplete}
          disabled={isCompleted}
          activeOpacity={0.8}
        >
          <Ionicons
            name={isCompleted ? 'checkmark-circle' : 'checkmark-circle-outline'}
            size={24}
            color="#fff"
          />
          <Text style={styles.completeText}>
            {isCompleted ? 'Lesson Completed' : 'Mark as Complete'}
          </Text>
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
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  title: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  metaRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.full,
    paddingVertical: 4,
    paddingHorizontal: SPACING.sm,
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metaText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textSecondary,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  introText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
    lineHeight: 26,
  },
  stepCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.md,
  },
  stepBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  stepBadgeText: {
    color: '#fff',
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.bold,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  stepDetail: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  tipCard: {
    backgroundColor: COLORS.amber + '10',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.amber + '30',
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  tipLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.amber,
  },
  tipText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text,
    lineHeight: 22,
  },
  challengeCard: {
    backgroundColor: COLORS.indigo + '10',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.sm,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.indigo + '30',
  },
  challengeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  challengeLabel: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.indigo,
  },
  challengeText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text,
    lineHeight: 22,
    marginTop: SPACING.sm,
  },
  completeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  completeButtonDone: {
    backgroundColor: COLORS.green,
    opacity: 0.7,
  },
  completeText: {
    color: '#fff',
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
  },
});
