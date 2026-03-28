// DadApp — Post Gear Screen
// Form for creating a new free gear listing
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { useAuth } from '../contexts/AuthContext';
import { createGearListing } from '../services/gear';

const CATEGORIES = [
  { name: 'Sports', icon: 'football-outline', color: '#EF4444' },
  { name: 'Outdoor', icon: 'leaf-outline', color: '#10B981' },
  { name: 'Tools', icon: 'construct-outline', color: '#F59E0B' },
  { name: 'Clothing', icon: 'shirt-outline', color: '#6366F1' },
  { name: 'School', icon: 'school-outline', color: '#3B82F6' },
  { name: 'Other', icon: 'ellipsis-horizontal-outline', color: '#8B5CF6' },
];

const CONDITIONS = [
  { name: 'New', desc: 'Never used, with or without tags', color: '#10B981' },
  { name: 'Good', desc: 'Gently used, works great', color: '#3B82F6' },
  { name: 'Fair', desc: 'Some wear, still functional', color: '#F59E0B' },
];

export default function PostGearScreen({ navigation }) {
  const { user } = useAuth();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(null);
  const [condition, setCondition] = useState(null);
  const [city, setCity] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isValid = title.trim().length > 0 && category && condition;

  const handleSubmit = async () => {
    if (!isValid) {
      Alert.alert('Missing Info', 'Please fill in the title, category, and condition.');
      return;
    }

    setSubmitting(true);
    try {
      await createGearListing(user.id, {
        title: title.trim(),
        description: description.trim(),
        category,
        condition: condition.toLowerCase(),
        city: city.trim() || null,
      });
      Alert.alert(
        'Gear Posted!',
        'Your gear is now listed in the exchange. Other dads can claim it!',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (err) {
      console.warn('Post gear failed:', err);
      Alert.alert('Error', 'Could not post your gear. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
          <Ionicons name="close" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Post Free Gear</Text>
        <View style={styles.headerBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        {/* Title */}
        <View style={styles.field}>
          <Text style={styles.label}>Title *</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Youth baseball glove, size M"
            placeholderTextColor={COLORS.textMuted}
            maxLength={100}
          />
        </View>

        {/* Description */}
        <View style={styles.field}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Details about the item — brand, size, any notes..."
            placeholderTextColor={COLORS.textMuted}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            maxLength={500}
          />
          <Text style={styles.charCount}>{description.length}/500</Text>
        </View>

        {/* Category Picker */}
        <View style={styles.field}>
          <Text style={styles.label}>Category *</Text>
          <View style={styles.optionsGrid}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat.name}
                style={[
                  styles.optionCard,
                  category === cat.name && { borderColor: cat.color, backgroundColor: cat.color + '15' },
                ]}
                onPress={() => setCategory(cat.name)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={cat.icon}
                  size={24}
                  color={category === cat.name ? cat.color : COLORS.textMuted}
                />
                <Text
                  style={[
                    styles.optionLabel,
                    category === cat.name && { color: cat.color },
                  ]}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Condition Picker */}
        <View style={styles.field}>
          <Text style={styles.label}>Condition *</Text>
          {CONDITIONS.map((cond) => (
            <TouchableOpacity
              key={cond.name}
              style={[
                styles.conditionOption,
                condition === cond.name && { borderColor: cond.color, backgroundColor: cond.color + '10' },
              ]}
              onPress={() => setCondition(cond.name)}
              activeOpacity={0.7}
            >
              <View style={styles.conditionLeft}>
                <View
                  style={[
                    styles.radio,
                    condition === cond.name && { borderColor: cond.color },
                  ]}
                >
                  {condition === cond.name && (
                    <View style={[styles.radioInner, { backgroundColor: cond.color }]} />
                  )}
                </View>
                <View>
                  <Text
                    style={[
                      styles.conditionName,
                      condition === cond.name && { color: cond.color },
                    ]}
                  >
                    {cond.name}
                  </Text>
                  <Text style={styles.conditionDesc}>{cond.desc}</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Location */}
        <View style={styles.field}>
          <Text style={styles.label}>City / Location</Text>
          <TextInput
            style={styles.input}
            value={city}
            onChangeText={setCity}
            placeholder="e.g. Olympia, WA"
            placeholderTextColor={COLORS.textMuted}
            maxLength={100}
          />
        </View>

        {/* Submit */}
        <TouchableOpacity
          style={[styles.submitBtn, !isValid && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={submitting || !isValid}
          activeOpacity={0.8}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="gift-outline" size={20} color="#FFFFFF" />
              <Text style={styles.submitBtnText}>Post Gear for Free</Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.disclaimer}>
          By posting, you agree to give this item away for free to a fellow dad in need.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
  },
  form: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  field: {
    marginBottom: SPACING.lg,
  },
  label: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  input: {
    backgroundColor: COLORS.bgInput,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  textArea: {
    minHeight: 100,
  },
  charCount: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    textAlign: 'right',
    marginTop: SPACING.xs,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  optionCard: {
    width: '31%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    gap: SPACING.xs,
  },
  optionLabel: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.medium,
    color: COLORS.textMuted,
  },
  conditionOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  conditionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  conditionName: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  conditionDesc: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  submitBtnDisabled: {
    opacity: 0.5,
  },
  submitBtnText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: '#FFFFFF',
  },
  disclaimer: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: SPACING.md,
    lineHeight: 18,
  },
});
