import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { saveProfile, setOnboarded, getProfile } from '../utils/storage';

const LIFE_STAGES = [
  { id: 'middle-school', label: 'Middle School', icon: 'school-outline' },
  { id: 'high-school', label: 'High School', icon: 'book-outline' },
  { id: 'college', label: 'College / Trade School', icon: 'library-outline' },
  { id: 'working', label: 'Working', icon: 'briefcase-outline' },
  { id: 'military', label: 'Military', icon: 'shield-outline' },
];

const INTERESTS = [
  { id: 'money', label: 'Money & Budgeting', icon: 'cash-outline' },
  { id: 'cars', label: 'Cars & Driving', icon: 'car-outline' },
  { id: 'cooking', label: 'Cooking', icon: 'restaurant-outline' },
  { id: 'fitness', label: 'Fitness', icon: 'barbell-outline' },
  { id: 'home-repair', label: 'Home Repair', icon: 'hammer-outline' },
  { id: 'career', label: 'Career & Jobs', icon: 'trending-up-outline' },
  { id: 'style', label: 'Style & Grooming', icon: 'cut-outline' },
  { id: 'outdoors', label: 'Outdoors', icon: 'bonfire-outline' },
  { id: 'social', label: 'Social Skills', icon: 'people-outline' },
  { id: 'legal', label: 'Legal & Rights', icon: 'document-text-outline' },
];

export default function OnboardingScreen({ onComplete }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [lifeStage, setLifeStage] = useState('');
  const [interests, setInterests] = useState([]);

  const toggleInterest = (id) => {
    setInterests((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleFinish = async () => {
    const profile = await getProfile();
    profile.name = name;
    profile.age = age;
    profile.lifeStage = lifeStage;
    profile.interests = interests;
    await saveProfile(profile);
    await setOnboarded();
    onComplete();
  };

  const canAdvance = () => {
    if (step === 0) return name.trim().length > 0;
    if (step === 1) return age.trim().length > 0;
    if (step === 2) return lifeStage.length > 0;
    if (step === 3) return interests.length >= 1;
    return true;
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Progress bar */}
        <View style={styles.progressBar}>
          {[0, 1, 2, 3].map((i) => (
            <View
              key={i}
              style={[styles.progressDot, i <= step && styles.progressDotActive]}
            />
          ))}
        </View>

        {step === 0 && (
          <View style={styles.stepContainer}>
            <Text style={styles.emoji}>👊</Text>
            <Text style={styles.title}>Welcome to Dad App</Text>
            <Text style={styles.subtitle}>
              Real skills. Real talk. No judgment.{'\n'}Let's get you set up.
            </Text>
            <Text style={styles.label}>What's your name?</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Your first name"
              placeholderTextColor={COLORS.textMuted}
              autoFocus
            />
          </View>
        )}

        {step === 1 && (
          <View style={styles.stepContainer}>
            <Text style={styles.emoji}>📋</Text>
            <Text style={styles.title}>How old are you?</Text>
            <Text style={styles.subtitle}>
              This helps us show you the right content for where you're at.
            </Text>
            <TextInput
              style={styles.input}
              value={age}
              onChangeText={setAge}
              placeholder="Your age"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="numeric"
              maxLength={2}
              autoFocus
            />
          </View>
        )}

        {step === 2 && (
          <View style={styles.stepContainer}>
            <Text style={styles.emoji}>🎯</Text>
            <Text style={styles.title}>Where are you at in life?</Text>
            <Text style={styles.subtitle}>Pick the one that fits best.</Text>
            {LIFE_STAGES.map((stage) => (
              <TouchableOpacity
                key={stage.id}
                style={[
                  styles.optionCard,
                  lifeStage === stage.id && styles.optionCardActive,
                ]}
                onPress={() => setLifeStage(stage.id)}
              >
                <Ionicons
                  name={stage.icon}
                  size={24}
                  color={lifeStage === stage.id ? COLORS.primary : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.optionLabel,
                    lifeStage === stage.id && styles.optionLabelActive,
                  ]}
                >
                  {stage.label}
                </Text>
                {lifeStage === stage.id && (
                  <Ionicons name="checkmark-circle" size={24} color={COLORS.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}

        {step === 3 && (
          <View style={styles.stepContainer}>
            <Text style={styles.emoji}>💪</Text>
            <Text style={styles.title}>What do you want to learn?</Text>
            <Text style={styles.subtitle}>
              Pick as many as you want. You can always change this later.
            </Text>
            <View style={styles.interestGrid}>
              {INTERESTS.map((interest) => (
                <TouchableOpacity
                  key={interest.id}
                  style={[
                    styles.interestChip,
                    interests.includes(interest.id) && styles.interestChipActive,
                  ]}
                  onPress={() => toggleInterest(interest.id)}
                >
                  <Ionicons
                    name={interest.icon}
                    size={18}
                    color={
                      interests.includes(interest.id) ? COLORS.text : COLORS.textSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.interestLabel,
                      interests.includes(interest.id) && styles.interestLabelActive,
                    ]}
                  >
                    {interest.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Navigation buttons */}
      <View style={styles.footer}>
        {step > 0 && (
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setStep(step - 1)}
          >
            <Ionicons name="arrow-back" size={20} color={COLORS.textSecondary} />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.nextButton, !canAdvance() && styles.nextButtonDisabled]}
          onPress={() => {
            if (!canAdvance()) return;
            if (step < 3) setStep(step + 1);
            else handleFinish();
          }}
          disabled={!canAdvance()}
        >
          <Text style={styles.nextText}>
            {step === 3 ? "Let's Go" : 'Next'}
          </Text>
          <Ionicons name="arrow-forward" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scroll: {
    flexGrow: 1,
    padding: SPACING.lg,
  },
  progressBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xl,
    marginTop: SPACING.md,
  },
  progressDot: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.bgElevated,
  },
  progressDotActive: {
    backgroundColor: COLORS.primary,
  },
  stepContainer: {
    flex: 1,
    alignItems: 'center',
  },
  emoji: {
    fontSize: 48,
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
    lineHeight: 24,
  },
  label: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
    alignSelf: 'flex-start',
  },
  input: {
    width: '100%',
    backgroundColor: COLORS.bgInput,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    fontSize: FONTS.sizes.lg,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  optionCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.md,
  },
  optionCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '15',
  },
  optionLabel: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    fontWeight: FONTS.weights.medium,
  },
  optionLabelActive: {
    color: COLORS.text,
  },
  interestGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    justifyContent: 'center',
  },
  interestChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.sm + 2,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.xs,
  },
  interestChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '20',
  },
  interestLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    fontWeight: FONTS.weights.medium,
  },
  interestLabelActive: {
    color: COLORS.text,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  backText: {
    color: COLORS.textSecondary,
    fontSize: FONTS.sizes.md,
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.sm + 4,
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
    marginLeft: 'auto',
  },
  nextButtonDisabled: {
    opacity: 0.4,
  },
  nextText: {
    color: '#fff',
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
  },
});
