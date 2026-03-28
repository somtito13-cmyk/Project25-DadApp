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
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { signUp } from '../services/auth';
import { saveProfile, setOnboarded, getProfile } from '../utils/storage';

const ROLES = [
  { id: 'kid', label: "I'm a Kid / Teen", icon: 'person-outline', desc: 'Learn skills, find mentors, join programs' },
  { id: 'guardian', label: "I'm a Mom / Guardian", icon: 'people-outline', desc: "Find resources and mentors for your child" },
  { id: 'mentor', label: "I'm a Mentor", icon: 'hand-left-outline', desc: 'Volunteer to teach skills and guide youth' },
  { id: 'org', label: "I'm an Organization", icon: 'business-outline', desc: 'List your programs and reach families' },
  { id: 'sponsor', label: "I'm a Sponsor / Donor", icon: 'heart-outline', desc: 'Fund gear, fees, and programs for kids' },
];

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

const MENTOR_SKILLS = [
  { id: 'hunting', label: 'Hunting', icon: 'leaf-outline' },
  { id: 'fishing', label: 'Fishing', icon: 'fish-outline' },
  { id: 'auto-repair', label: 'Auto Repair', icon: 'car-outline' },
  { id: 'woodworking', label: 'Woodworking', icon: 'hammer-outline' },
  { id: 'home-maintenance', label: 'Home Maintenance', icon: 'construct-outline' },
  { id: 'cooking', label: 'Cooking', icon: 'restaurant-outline' },
  { id: 'financial', label: 'Financial Literacy', icon: 'cash-outline' },
  { id: 'sports', label: 'Sports Coaching', icon: 'football-outline' },
  { id: 'trades', label: 'Trades (Electrical, Plumbing)', icon: 'flash-outline' },
  { id: 'outdoors', label: 'Outdoor Skills', icon: 'bonfire-outline' },
  { id: 'career', label: 'Career Guidance', icon: 'briefcase-outline' },
  { id: 'life-skills', label: 'General Life Skills', icon: 'school-outline' },
];

// Total steps varies by role
function getTotalSteps(role) {
  if (role === 'kid') return 6;        // role → name → age → life stage → interests → account
  if (role === 'guardian') return 4;    // role → name → child info → account
  if (role === 'mentor') return 5;     // role → name → skills → bio → account
  if (role === 'org') return 4;        // role → org name → description → account
  if (role === 'sponsor') return 3;    // role → name → account
  return 6;
}

export default function OnboardingScreen({ onComplete }) {
  const [step, setStep] = useState(0);
  const [role, setRole] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [lifeStage, setLifeStage] = useState('');
  const [interests, setInterests] = useState([]);
  const [mentorSkills, setMentorSkills] = useState([]);
  const [bio, setBio] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [childName, setChildName] = useState('');
  const [orgDescription, setOrgDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [skipAccount, setSkipAccount] = useState(false);

  const toggleItem = (list, setList, id) => {
    setList((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  // Determine which step content to show based on role
  const getStepContent = () => {
    if (step === 0) return 'role';

    if (role === 'kid') {
      const kidSteps = ['role', 'name', 'age', 'lifeStage', 'interests', 'account'];
      return kidSteps[step];
    }
    if (role === 'guardian') {
      const guardianSteps = ['role', 'name', 'childInfo', 'account'];
      return guardianSteps[step];
    }
    if (role === 'mentor') {
      const mentorSteps = ['role', 'name', 'mentorSkills', 'bio', 'account'];
      return mentorSteps[step];
    }
    if (role === 'org') {
      const orgSteps = ['role', 'name', 'orgDescription', 'account'];
      return orgSteps[step];
    }
    if (role === 'sponsor') {
      const sponsorSteps = ['role', 'name', 'account'];
      return sponsorSteps[step];
    }
    return 'role';
  };

  const canAdvance = () => {
    const content = getStepContent();
    switch (content) {
      case 'role': return role.length > 0;
      case 'name': return name.trim().length > 0;
      case 'age': return age.trim().length > 0;
      case 'lifeStage': return lifeStage.length > 0;
      case 'interests': return interests.length >= 1;
      case 'mentorSkills': return mentorSkills.length >= 1;
      case 'bio': return bio.trim().length > 10;
      case 'childInfo': return childName.trim().length > 0;
      case 'orgDescription': return orgDescription.trim().length > 10;
      case 'account': return skipAccount || (email.trim().length > 0 && password.length >= 6);
      default: return true;
    }
  };

  const handleFinish = async () => {
    setIsSubmitting(true);

    try {
      if (!skipAccount && email && password) {
        // Create Supabase account
        await signUp({
          email,
          password,
          role,
          name,
          age,
          lifeStage,
          interests: role === 'mentor' ? mentorSkills : interests,
        });
      }

      // Also save locally (works offline / without account)
      const profile = await getProfile();
      profile.name = name;
      profile.age = age;
      profile.lifeStage = lifeStage;
      profile.interests = role === 'mentor' ? mentorSkills : interests;
      profile.role = role;
      await saveProfile(profile);
      await setOnboarded();
      onComplete();
    } catch (err) {
      Alert.alert('Error', err.message || 'Something went wrong. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalSteps = getTotalSteps(role || 'kid');
  const currentContent = getStepContent();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Progress bar */}
        <View style={styles.progressBar}>
          {Array.from({ length: totalSteps }, (_, i) => (
            <View
              key={i}
              style={[styles.progressDot, i <= step && styles.progressDotActive]}
            />
          ))}
        </View>

        {/* Step 0: Role Selection */}
        {currentContent === 'role' && (
          <View style={styles.stepContainer}>
            <Text style={styles.emoji}>👋</Text>
            <Text style={styles.title}>Welcome to DadApp</Text>
            <Text style={styles.subtitle}>
              A village in your pocket.{'\n'}How are you here to help?
            </Text>
            {ROLES.map((r) => (
              <TouchableOpacity
                key={r.id}
                style={[styles.optionCard, role === r.id && styles.optionCardActive]}
                onPress={() => setRole(r.id)}
              >
                <Ionicons
                  name={r.icon}
                  size={24}
                  color={role === r.id ? COLORS.primary : COLORS.textSecondary}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.optionLabel, role === r.id && styles.optionLabelActive]}>
                    {r.label}
                  </Text>
                  <Text style={styles.optionDesc}>{r.desc}</Text>
                </View>
                {role === r.id && (
                  <Ionicons name="checkmark-circle" size={24} color={COLORS.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Name (all roles) */}
        {currentContent === 'name' && (
          <View style={styles.stepContainer}>
            <Text style={styles.emoji}>{role === 'org' ? '🏢' : '👊'}</Text>
            <Text style={styles.title}>
              {role === 'org' ? "What's your organization's name?" : "What's your name?"}
            </Text>
            <Text style={styles.subtitle}>
              {role === 'mentor'
                ? "Youth and guardians will see this on your profile."
                : role === 'org'
                ? "This will appear in the program directory."
                : "This is how we'll greet you."}
            </Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder={role === 'org' ? 'Organization name' : 'Your first name'}
              placeholderTextColor={COLORS.textMuted}
              autoFocus
            />
          </View>
        )}

        {/* Age (kid only) */}
        {currentContent === 'age' && (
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
            {parseInt(age) > 0 && parseInt(age) < 13 && (
              <View style={styles.coppaNotice}>
                <Ionicons name="information-circle" size={18} color={COLORS.amber} />
                <Text style={styles.coppaText}>
                  Under 13? You'll need a parent or guardian to create your account.
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Life Stage (kid only) */}
        {currentContent === 'lifeStage' && (
          <View style={styles.stepContainer}>
            <Text style={styles.emoji}>🎯</Text>
            <Text style={styles.title}>Where are you at in life?</Text>
            <Text style={styles.subtitle}>Pick the one that fits best.</Text>
            {LIFE_STAGES.map((stage) => (
              <TouchableOpacity
                key={stage.id}
                style={[styles.optionCard, lifeStage === stage.id && styles.optionCardActive]}
                onPress={() => setLifeStage(stage.id)}
              >
                <Ionicons
                  name={stage.icon}
                  size={24}
                  color={lifeStage === stage.id ? COLORS.primary : COLORS.textSecondary}
                />
                <Text style={[styles.optionLabel, lifeStage === stage.id && styles.optionLabelActive]}>
                  {stage.label}
                </Text>
                {lifeStage === stage.id && (
                  <Ionicons name="checkmark-circle" size={24} color={COLORS.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Interests (kid only) */}
        {currentContent === 'interests' && (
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
                  style={[styles.interestChip, interests.includes(interest.id) && styles.interestChipActive]}
                  onPress={() => toggleItem(interests, setInterests, interest.id)}
                >
                  <Ionicons
                    name={interest.icon}
                    size={18}
                    color={interests.includes(interest.id) ? COLORS.text : COLORS.textSecondary}
                  />
                  <Text style={[styles.interestLabel, interests.includes(interest.id) && styles.interestLabelActive]}>
                    {interest.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Mentor Skills */}
        {currentContent === 'mentorSkills' && (
          <View style={styles.stepContainer}>
            <Text style={styles.emoji}>🛠️</Text>
            <Text style={styles.title}>What can you teach?</Text>
            <Text style={styles.subtitle}>
              Select the skills you're willing to mentor youth on.
            </Text>
            <View style={styles.interestGrid}>
              {MENTOR_SKILLS.map((skill) => (
                <TouchableOpacity
                  key={skill.id}
                  style={[styles.interestChip, mentorSkills.includes(skill.id) && styles.interestChipActive]}
                  onPress={() => toggleItem(mentorSkills, setMentorSkills, skill.id)}
                >
                  <Ionicons
                    name={skill.icon}
                    size={18}
                    color={mentorSkills.includes(skill.id) ? COLORS.text : COLORS.textSecondary}
                  />
                  <Text style={[styles.interestLabel, mentorSkills.includes(skill.id) && styles.interestLabelActive]}>
                    {skill.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Mentor Bio */}
        {currentContent === 'bio' && (
          <View style={styles.stepContainer}>
            <Text style={styles.emoji}>📝</Text>
            <Text style={styles.title}>Tell us about yourself</Text>
            <Text style={styles.subtitle}>
              Why do you want to mentor? What's your experience? Guardians will see this.
            </Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={bio}
              onChangeText={setBio}
              placeholder="I've been a carpenter for 15 years and want to pass on what I know..."
              placeholderTextColor={COLORS.textMuted}
              multiline
              numberOfLines={5}
              textAlignVertical="top"
            />
          </View>
        )}

        {/* Guardian — Child Info */}
        {currentContent === 'childInfo' && (
          <View style={styles.stepContainer}>
            <Text style={styles.emoji}>👶</Text>
            <Text style={styles.title}>Tell us about your child</Text>
            <Text style={styles.subtitle}>
              You can add more children later from your dashboard.
            </Text>
            <Text style={styles.label}>Child's first name</Text>
            <TextInput
              style={styles.input}
              value={childName}
              onChangeText={setChildName}
              placeholder="Their first name"
              placeholderTextColor={COLORS.textMuted}
              autoFocus
            />
          </View>
        )}

        {/* Org Description */}
        {currentContent === 'orgDescription' && (
          <View style={styles.stepContainer}>
            <Text style={styles.emoji}>📋</Text>
            <Text style={styles.title}>Describe your organization</Text>
            <Text style={styles.subtitle}>
              What programs do you offer? Who do you serve? Families will see this.
            </Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={orgDescription}
              onChangeText={setOrgDescription}
              placeholder="We provide youth sports programs for ages 8-18 in the Olympia area..."
              placeholderTextColor={COLORS.textMuted}
              multiline
              numberOfLines={5}
              textAlignVertical="top"
            />
          </View>
        )}

        {/* Account Creation (all roles) */}
        {currentContent === 'account' && (
          <View style={styles.stepContainer}>
            <Text style={styles.emoji}>🔐</Text>
            <Text style={styles.title}>Create Your Account</Text>
            <Text style={styles.subtitle}>
              {role === 'kid'
                ? "An account lets you save progress and connect with mentors."
                : "An account lets you access all platform features."}
            </Text>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="your@email.com"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoFocus
            />
            <View style={{ height: SPACING.md }} />
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="At least 6 characters"
              placeholderTextColor={COLORS.textMuted}
              secureTextEntry
            />

            {role === 'kid' && (
              <TouchableOpacity
                style={styles.skipLink}
                onPress={() => {
                  setSkipAccount(true);
                  handleFinish();
                }}
              >
                <Text style={styles.skipText}>Skip for now — just explore lessons</Text>
              </TouchableOpacity>
            )}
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
          style={[styles.nextButton, (!canAdvance() || isSubmitting) && styles.nextButtonDisabled]}
          onPress={() => {
            if (!canAdvance() || isSubmitting) return;
            if (step < totalSteps - 1) setStep(step + 1);
            else handleFinish();
          }}
          disabled={!canAdvance() || isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Text style={styles.nextText}>
                {step === totalSteps - 1 ? "Let's Go" : 'Next'}
              </Text>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </>
          )}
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
  textArea: {
    minHeight: 120,
    fontSize: FONTS.sizes.md,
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
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    fontWeight: FONTS.weights.medium,
  },
  optionLabelActive: {
    color: COLORS.text,
  },
  optionDesc: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginTop: 2,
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
  coppaNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.amber + '15',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.amber + '30',
  },
  coppaText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.amber,
    lineHeight: 20,
  },
  skipLink: {
    marginTop: SPACING.lg,
    padding: SPACING.md,
  },
  skipText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
    textDecorationLine: 'underline',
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
    minWidth: 100,
    justifyContent: 'center',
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
