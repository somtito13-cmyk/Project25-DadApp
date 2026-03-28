// DadApp — Session Log Screen
// For mentors to log a mentorship session with a youth
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { useAuth } from '../contexts/AuthContext';
import { getActiveMatches } from '../services/mentors';
import { addSessionLog } from '../services/portfolio';

// ─── Skills that can be covered in a session ───
const AVAILABLE_SKILLS = [
  'Budgeting',
  'Credit & Banking',
  'Taxes',
  'Scam Awareness',
  'Tool Use',
  'Auto Repair',
  'Home Repair',
  'Plumbing',
  'Apartment / Leases',
  'Health Insurance',
  'Cooking',
  'Laundry & Cleaning',
  'Job Skills',
  'Communication',
  'Goal Setting',
  'Conflict Resolution',
  'Time Management',
  'Other',
];

// ─── Duration Options ───
const HOURS = [0, 1, 2, 3, 4];
const MINUTES = [0, 15, 30, 45];

export default function SessionLogScreen({ navigation }) {
  const { user } = useAuth();

  // Form state
  const [matches, setMatches] = useState([]);
  const [selectedYouth, setSelectedYouth] = useState(null);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]); // YYYY-MM-DD
  const [hours, setHours] = useState(1);
  const [minutes, setMinutes] = useState(0);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [notes, setNotes] = useState('');

  // UI state
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showYouthPicker, setShowYouthPicker] = useState(false);

  // Load active matches (youth the mentor is connected with)
  const loadMatches = useCallback(async () => {
    if (!user?.id) return;
    setLoadingMatches(true);
    try {
      const data = await getActiveMatches(user.id);
      // Filter to matches where current user is the mentor
      const mentorMatches = data.filter((m) => m.mentor_id === user.id);
      setMatches(mentorMatches);
      if (mentorMatches.length === 1) {
        setSelectedYouth(mentorMatches[0]);
      }
    } catch (err) {
      console.warn('Failed to load matches:', err);
    } finally {
      setLoadingMatches(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  // Toggle a skill chip
  const toggleSkill = (skill) => {
    setSelectedSkills((prev) =>
      prev.includes(skill)
        ? prev.filter((s) => s !== skill)
        : [...prev, skill]
    );
  };

  // Validate and submit
  const handleSubmit = async () => {
    if (!selectedYouth) {
      Alert.alert('Select Youth', 'Please select a youth for this session.');
      return;
    }
    if (hours === 0 && minutes === 0) {
      Alert.alert('Duration Required', 'Please select a session duration.');
      return;
    }
    if (selectedSkills.length === 0) {
      Alert.alert('Skills Required', 'Please select at least one skill covered in this session.');
      return;
    }

    const durationHours = hours + minutes / 60;

    setSubmitting(true);
    try {
      await addSessionLog(user.id, selectedYouth.youth_id, {
        date,
        duration_hours: durationHours,
        skills_covered: selectedSkills,
        notes,
      });

      Alert.alert(
        'Session Logged!',
        `Great work! ${durationHours}h session with ${selectedYouth.youth?.full_name || 'your mentee'} has been recorded.`,
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (err) {
      console.warn('Submit session error:', err);
      Alert.alert('Error', 'Failed to log session. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Loading ───
  if (loadingMatches) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading your mentees...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ─── No matches ───
  if (matches.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Ionicons name="people-outline" size={48} color={COLORS.textMuted} />
          <Text style={styles.loadingText}>No active mentees yet</Text>
          <Text style={[styles.loadingText, { fontSize: FONTS.sizes.sm }]}>
            Connect with a youth to start logging sessions.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* ─── Page Title ─── */}
        <View style={styles.pageHeader}>
          <Ionicons name="clipboard-outline" size={28} color={COLORS.primary} />
          <Text style={styles.pageTitle}>Log a Session</Text>
          <Text style={styles.pageSubtitle}>
            Record a mentorship session with your mentee.
          </Text>
        </View>

        {/* ─── Select Youth ─── */}
        <Text style={styles.fieldLabel}>Youth</Text>
        <TouchableOpacity
          style={styles.selectButton}
          onPress={() => setShowYouthPicker(!showYouthPicker)}
        >
          {selectedYouth ? (
            <View style={styles.selectedYouthRow}>
              <View style={styles.miniAvatar}>
                <Text style={styles.miniAvatarText}>
                  {(selectedYouth.youth?.full_name || '?')[0].toUpperCase()}
                </Text>
              </View>
              <Text style={styles.selectedYouthName}>
                {selectedYouth.youth?.full_name || 'Youth'}
              </Text>
            </View>
          ) : (
            <Text style={styles.placeholderText}>Select a mentee...</Text>
          )}
          <Ionicons
            name={showYouthPicker ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={COLORS.textMuted}
          />
        </TouchableOpacity>

        {showYouthPicker && (
          <View style={styles.pickerDropdown}>
            {matches.map((match) => (
              <TouchableOpacity
                key={match.id}
                style={[
                  styles.pickerOption,
                  selectedYouth?.id === match.id && styles.pickerOptionSelected,
                ]}
                onPress={() => {
                  setSelectedYouth(match);
                  setShowYouthPicker(false);
                }}
              >
                <View style={styles.miniAvatar}>
                  <Text style={styles.miniAvatarText}>
                    {(match.youth?.full_name || '?')[0].toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.pickerOptionText}>
                  {match.youth?.full_name || 'Youth'}
                </Text>
                {selectedYouth?.id === match.id && (
                  <Ionicons name="checkmark" size={20} color={COLORS.green} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* ─── Date ─── */}
        <Text style={styles.fieldLabel}>Date</Text>
        <View style={styles.dateRow}>
          <TextInput
            style={styles.dateInput}
            value={date}
            onChangeText={setDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="default"
            maxLength={10}
          />
          <TouchableOpacity
            style={styles.todayButton}
            onPress={() => setDate(new Date().toISOString().split('T')[0])}
          >
            <Text style={styles.todayButtonText}>Today</Text>
          </TouchableOpacity>
        </View>

        {/* ─── Duration ─── */}
        <Text style={styles.fieldLabel}>Duration</Text>
        <View style={styles.durationContainer}>
          <View style={styles.durationSection}>
            <Text style={styles.durationLabel}>Hours</Text>
            <View style={styles.durationOptions}>
              {HOURS.map((h) => (
                <TouchableOpacity
                  key={`h-${h}`}
                  style={[
                    styles.durationChip,
                    hours === h && styles.durationChipSelected,
                  ]}
                  onPress={() => setHours(h)}
                >
                  <Text
                    style={[
                      styles.durationChipText,
                      hours === h && styles.durationChipTextSelected,
                    ]}
                  >
                    {h}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <View style={styles.durationSection}>
            <Text style={styles.durationLabel}>Minutes</Text>
            <View style={styles.durationOptions}>
              {MINUTES.map((m) => (
                <TouchableOpacity
                  key={`m-${m}`}
                  style={[
                    styles.durationChip,
                    minutes === m && styles.durationChipSelected,
                  ]}
                  onPress={() => setMinutes(m)}
                >
                  <Text
                    style={[
                      styles.durationChipText,
                      minutes === m && styles.durationChipTextSelected,
                    ]}
                  >
                    {m}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <View style={styles.durationTotal}>
            <Ionicons name="time-outline" size={16} color={COLORS.green} />
            <Text style={styles.durationTotalText}>
              {hours}h {minutes}m total
            </Text>
          </View>
        </View>

        {/* ─── Skills Covered ─── */}
        <Text style={styles.fieldLabel}>
          Skills Covered
          {selectedSkills.length > 0 && (
            <Text style={styles.fieldCount}> ({selectedSkills.length})</Text>
          )}
        </Text>
        <View style={styles.skillsGrid}>
          {AVAILABLE_SKILLS.map((skill) => {
            const isSelected = selectedSkills.includes(skill);
            return (
              <TouchableOpacity
                key={skill}
                style={[
                  styles.skillChip,
                  isSelected && styles.skillChipSelected,
                ]}
                onPress={() => toggleSkill(skill)}
              >
                {isSelected && (
                  <Ionicons name="checkmark" size={14} color="#fff" style={{ marginRight: 4 }} />
                )}
                <Text
                  style={[
                    styles.skillChipText,
                    isSelected && styles.skillChipTextSelected,
                  ]}
                >
                  {skill}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ─── Notes ─── */}
        <Text style={styles.fieldLabel}>Notes (optional)</Text>
        <TextInput
          style={styles.notesInput}
          value={notes}
          onChangeText={setNotes}
          placeholder="What did you cover? Any highlights or areas to revisit?"
          placeholderTextColor={COLORS.textMuted}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        {/* ─── Submit ─── */}
        <TouchableOpacity
          style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Ionicons name="checkmark-circle-outline" size={22} color="#fff" />
              <Text style={styles.submitButtonText}>Log Session</Text>
            </>
          )}
        </TouchableOpacity>

        <View style={{ height: SPACING.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scroll: {
    padding: SPACING.lg,
  },

  // Loading
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  loadingText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },

  // Page Header
  pageHeader: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  pageTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    marginTop: SPACING.sm,
  },
  pageSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },

  // Field Labels
  fieldLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
    marginBottom: SPACING.sm,
    marginTop: SPACING.md,
  },
  fieldCount: {
    color: COLORS.primary,
    fontWeight: FONTS.weights.bold,
  },

  // Youth Select
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  selectedYouthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  selectedYouthName: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text,
  },
  placeholderText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textMuted,
  },
  miniAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniAvatarText: {
    color: COLORS.text,
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.bold,
  },

  // Picker Dropdown
  pickerDropdown: {
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    marginTop: SPACING.xs,
    overflow: 'hidden',
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    gap: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  pickerOptionSelected: {
    backgroundColor: COLORS.primary + '15',
  },
  pickerOptionText: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
  },

  // Date
  dateRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  dateInput: {
    flex: 1,
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
  },
  todayButton: {
    backgroundColor: COLORS.bgElevated,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayButtonText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.primary,
  },

  // Duration
  durationContainer: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  durationSection: {
    marginBottom: SPACING.md,
  },
  durationLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginBottom: SPACING.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  durationOptions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  durationChip: {
    width: 48,
    height: 40,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationChipSelected: {
    backgroundColor: COLORS.primary,
  },
  durationChipText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.textSecondary,
  },
  durationChipTextSelected: {
    color: '#fff',
  },
  durationTotal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  durationTotalText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.green,
  },

  // Skills
  skillsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  skillChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  skillChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  skillChipText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
  },
  skillChipTextSelected: {
    color: '#fff',
    fontWeight: FONTS.weights.medium,
  },

  // Notes
  notesInput: {
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
    minHeight: 120,
    lineHeight: 22,
  },

  // Submit
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    marginTop: SPACING.xl,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
  },
});
