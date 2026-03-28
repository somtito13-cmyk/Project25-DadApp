// DadApp — Sponsor Browse Screen
// Browse and donate to sponsorship opportunities: gear, programs, general fund
import React, { useState } from 'react';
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
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { useAuth } from '../contexts/AuthContext';
import { createSponsorshipRecord } from '../services/sponsorship';

const SPONSORSHIP_TYPES = [
  {
    key: 'gear',
    icon: 'shirt-outline',
    color: COLORS.amber,
    title: "Sponsor a Kid's Gear",
    description: 'Fund specific gear from wish lists — cleats, backpacks, uniforms, and more.',
  },
  {
    key: 'program',
    icon: 'school-outline',
    color: COLORS.indigo,
    title: 'Fund a Program',
    description: 'Cover registration fees so a kid can join sports, camps, or after-school programs.',
  },
  {
    key: 'general',
    icon: 'heart-outline',
    color: COLORS.green,
    title: 'General Donation',
    description: 'Contribute to the DadApp fund. We direct it where it is needed most.',
  },
];

const SUGGESTED_AMOUNTS = [25, 50, 100];

const NETLIFY_BASE =
  process.env.EXPO_PUBLIC_NETLIFY_URL || 'https://dadapp.netlify.app';

function AmountChip({ amount, selected, onPress }) {
  return (
    <TouchableOpacity
      style={[styles.amountChip, selected && styles.amountChipSelected]}
      onPress={onPress}
    >
      <Text style={[styles.amountChipText, selected && styles.amountChipTextSelected]}>
        ${amount}
      </Text>
    </TouchableOpacity>
  );
}

function FrequencyToggle({ frequency, onChange }) {
  return (
    <View style={styles.frequencyRow}>
      <TouchableOpacity
        style={[styles.frequencyBtn, frequency === 'one-time' && styles.frequencyBtnActive]}
        onPress={() => onChange('one-time')}
      >
        <Text style={[styles.frequencyText, frequency === 'one-time' && styles.frequencyTextActive]}>
          One-time
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.frequencyBtn, frequency === 'monthly' && styles.frequencyBtnActive]}
        onPress={() => onChange('monthly')}
      >
        <Text style={[styles.frequencyText, frequency === 'monthly' && styles.frequencyTextActive]}>
          Monthly
        </Text>
      </TouchableOpacity>
    </View>
  );
}

export default function SponsorBrowseScreen({ navigation }) {
  const { user } = useAuth();
  const [selectedType, setSelectedType] = useState(null);
  const [selectedAmount, setSelectedAmount] = useState(null);
  const [customAmount, setCustomAmount] = useState('');
  const [frequency, setFrequency] = useState('one-time');
  const [submitting, setSubmitting] = useState(false);
  const [thankYou, setThankYou] = useState(false);

  const effectiveAmount = selectedAmount || (customAmount ? parseInt(customAmount, 10) : 0);

  const handleSelectAmount = (amt) => {
    setSelectedAmount(amt);
    setCustomAmount('');
  };

  const handleCustomAmountChange = (text) => {
    // Only allow digits
    const cleaned = text.replace(/[^0-9]/g, '');
    setCustomAmount(cleaned);
    setSelectedAmount(null);
  };

  const handleDonate = async () => {
    if (!selectedType) {
      Alert.alert('Select a type', 'Choose what you would like to sponsor.');
      return;
    }
    if (!effectiveAmount || effectiveAmount < 1) {
      Alert.alert('Enter an amount', 'Please select or enter a donation amount.');
      return;
    }

    setSubmitting(true);

    try {
      // Call the Netlify function to create a Stripe checkout session
      const response = await fetch(`${NETLIFY_BASE}/.netlify/functions/create-checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: effectiveAmount,
          type: selectedType,
          targetId: null, // For now, no specific target
          frequency,
          sponsorId: user?.id,
          successUrl: `${NETLIFY_BASE}/sponsor/success`,
          cancelUrl: `${NETLIFY_BASE}/sponsor/cancel`,
        }),
      });

      const result = await response.json();

      if (result.sessionUrl) {
        // If it's a real Stripe URL, open it in the browser
        if (result.sessionUrl.startsWith('http')) {
          await Linking.openURL(result.sessionUrl);
        }

        // If dev mode simulated success, record it directly
        if (result.simulated) {
          await createSponsorshipRecord(user.id, {
            amount: effectiveAmount,
            type: frequency,
            target_type: selectedType,
            target_id: null,
            stripe_session_id: result.sessionId || 'dev_simulated',
          });
        }

        setThankYou(true);
      } else {
        Alert.alert('Error', result.error || 'Could not create checkout session.');
      }
    } catch (err) {
      console.warn('Checkout error:', err);
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Thank you state
  if (thankYou) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.thankYouWrap}>
          <View style={styles.thankYouIcon}>
            <Ionicons name="checkmark-circle" size={64} color={COLORS.green} />
          </View>
          <Text style={styles.thankYouTitle}>Thank You!</Text>
          <Text style={styles.thankYouDesc}>
            Your ${effectiveAmount} {frequency === 'monthly' ? 'monthly ' : ''}donation makes a real
            difference in a young person's life.
          </Text>
          <TouchableOpacity
            style={styles.thankYouButton}
            onPress={() => navigation.navigate('SponsorDashboard')}
          >
            <Text style={styles.thankYouButtonText}>View My Sponsorships</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.thankYouSecondary}
            onPress={() => {
              setThankYou(false);
              setSelectedType(null);
              setSelectedAmount(null);
              setCustomAmount('');
              setFrequency('one-time');
            }}
          >
            <Text style={styles.thankYouSecondaryText}>Donate Again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Make a Difference</Text>
          <Text style={styles.headerSubtitle}>
            Choose how you want to help a young person thrive.
          </Text>
        </View>

        {/* Sponsorship Type Cards */}
        {SPONSORSHIP_TYPES.map((type) => {
          const isSelected = selectedType === type.key;
          return (
            <TouchableOpacity
              key={type.key}
              style={[styles.typeCard, isSelected && styles.typeCardSelected]}
              onPress={() => setSelectedType(type.key)}
              activeOpacity={0.7}
            >
              <View style={[styles.typeIconWrap, { backgroundColor: type.color + '20' }]}>
                <Ionicons name={type.icon} size={28} color={type.color} />
              </View>
              <View style={styles.typeContent}>
                <Text style={styles.typeTitle}>{type.title}</Text>
                <Text style={styles.typeDesc}>{type.description}</Text>
              </View>
              {isSelected && (
                <Ionicons name="checkmark-circle" size={24} color={COLORS.primary} />
              )}
            </TouchableOpacity>
          );
        })}

        {/* Amount Selection */}
        {selectedType && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Select Amount</Text>
            <View style={styles.amountRow}>
              {SUGGESTED_AMOUNTS.map((amt) => (
                <AmountChip
                  key={amt}
                  amount={amt}
                  selected={selectedAmount === amt}
                  onPress={() => handleSelectAmount(amt)}
                />
              ))}
            </View>
            <View style={styles.customAmountRow}>
              <Text style={styles.dollarSign}>$</Text>
              <TextInput
                style={styles.customAmountInput}
                placeholder="Custom amount"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="number-pad"
                value={customAmount}
                onChangeText={handleCustomAmountChange}
              />
            </View>
          </View>
        )}

        {/* Frequency Toggle */}
        {selectedType && effectiveAmount > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Frequency</Text>
            <FrequencyToggle frequency={frequency} onChange={setFrequency} />
          </View>
        )}

        {/* Donate Button */}
        {selectedType && effectiveAmount > 0 && (
          <TouchableOpacity
            style={[styles.donateButton, submitting && styles.donateButtonDisabled]}
            onPress={handleDonate}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="heart" size={20} color="#fff" />
                <Text style={styles.donateButtonText}>
                  Donate ${effectiveAmount}{frequency === 'monthly' ? '/mo' : ''}
                </Text>
              </>
            )}
          </TouchableOpacity>
        )}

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
    marginBottom: SPACING.lg,
  },
  headerTitle: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: FONTS.weights.heavy,
    color: COLORS.text,
  },
  headerSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    lineHeight: 20,
  },
  typeCard: {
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
  typeCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '08',
  },
  typeIconWrap: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeContent: {
    flex: 1,
  },
  typeTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  typeDesc: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginTop: 2,
    lineHeight: 18,
  },
  section: {
    marginTop: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  amountRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  amountChip: {
    flex: 1,
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  amountChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  amountChipText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  amountChipTextSelected: {
    color: '#fff',
  },
  customAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgInput,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: SPACING.sm,
    paddingHorizontal: SPACING.md,
  },
  dollarSign: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.textSecondary,
    marginRight: SPACING.xs,
  },
  customAmountInput: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
    paddingVertical: SPACING.sm,
  },
  frequencyRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.full,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  frequencyBtn: {
    flex: 1,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderRadius: RADIUS.full,
  },
  frequencyBtnActive: {
    backgroundColor: COLORS.primary,
  },
  frequencyText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.textMuted,
  },
  frequencyTextActive: {
    color: '#fff',
  },
  donateButton: {
    backgroundColor: COLORS.green,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.lg,
  },
  donateButtonDisabled: {
    opacity: 0.6,
  },
  donateButtonText: {
    color: '#fff',
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
  },
  // Thank you state
  thankYouWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  thankYouIcon: {
    marginBottom: SPACING.lg,
  },
  thankYouTitle: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: FONTS.weights.heavy,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  thankYouDesc: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: SPACING.lg,
  },
  thankYouButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    marginBottom: SPACING.md,
  },
  thankYouButtonText: {
    color: '#fff',
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
  },
  thankYouSecondary: {
    paddingVertical: SPACING.sm,
  },
  thankYouSecondaryText: {
    color: COLORS.primary,
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
  },
});
