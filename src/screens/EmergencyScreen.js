import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';

const EMERGENCIES = [
  {
    id: 'flat-tire',
    icon: 'car-outline',
    title: 'Flat Tire',
    color: '#F59E0B',
    steps: [
      'Pull over to a flat, safe area away from traffic.',
      'Turn on hazard lights and apply the parking brake.',
      'Get spare tire, jack, and lug wrench from trunk.',
      'Loosen lug nuts a half turn BEFORE jacking up the car.',
      'Jack up the car — place jack on the metal frame.',
      'Remove lug nuts, swap tire, hand-tighten in star pattern.',
      'Lower car, final tighten in star pattern.',
      'Drive to a tire shop — spare is temporary (50 mph max).',
    ],
  },
  {
    id: 'dead-battery',
    icon: 'battery-dead-outline',
    title: 'Dead Battery',
    color: '#EF4444',
    steps: [
      'Get jumper cables or a portable jump starter.',
      'RED cable → DEAD car positive (+) terminal.',
      'RED cable → GOOD car positive (+) terminal.',
      'BLACK cable → GOOD car negative (-) terminal.',
      'BLACK cable → bare metal on DEAD car (not the battery).',
      'Start the good car. Wait 2-3 minutes.',
      'Start the dead car. If nothing, wait and retry.',
      'Remove cables in REVERSE order.',
      'Drive the revived car 20+ minutes to recharge.',
    ],
  },
  {
    id: 'pipe-burst',
    icon: 'water-outline',
    title: 'Pipe Burst / Leak',
    color: '#3B82F6',
    steps: [
      'Find the main water shut-off valve (usually near the water meter, basement, or crawl space).',
      'Turn it clockwise to shut off water to the house.',
      'Turn on faucets to drain remaining water in pipes.',
      'If water is near electrical outlets, turn off the breaker.',
      'Mop up standing water to prevent damage.',
      'Call a plumber. For apartments, call your landlord first.',
      'Take photos of damage for insurance purposes.',
    ],
  },
  {
    id: 'power-out',
    icon: 'flash-off-outline',
    title: 'Power Outage',
    color: '#8B5CF6',
    steps: [
      'Check if it\'s just your place — look outside for neighbor lights.',
      'Check your breaker box — flip any tripped breakers (middle position) off, then on.',
      'If just your unit, check if you paid your electric bill.',
      'If neighborhood-wide, report to your power company (number is on your bill).',
      'Unplug sensitive electronics to prevent surge damage when power returns.',
      'Keep fridge/freezer closed — food stays cold 4-6 hours.',
      'Use flashlights, not candles (fire risk).',
    ],
  },
  {
    id: 'car-accident',
    icon: 'alert-circle-outline',
    title: 'Car Accident',
    color: '#F97316',
    steps: [
      'Check yourself and passengers for injuries.',
      'Call 911 if anyone is hurt.',
      'Move to safety if possible — pull to the shoulder.',
      'Turn on hazard lights.',
      'Do NOT admit fault. Say "I\'m not sure what happened."',
      'Exchange info: name, phone, insurance, license plate, driver\'s license.',
      'Take photos of ALL vehicles, damage, license plates, and the scene.',
      'File a police report — even for minor accidents.',
      'Call your insurance company within 24 hours.',
    ],
  },
  {
    id: 'locked-out',
    icon: 'lock-closed-outline',
    title: 'Locked Out',
    color: '#10B981',
    steps: [
      'Check all doors and windows — one might be unlocked.',
      'Check if you have a spare key anywhere (friend, family, hidden).',
      'For apartments: call your landlord or property management.',
      'For cars: check if your insurance includes roadside assistance (many do).',
      'Call a locksmith — get a price estimate BEFORE they start. Average is $50-100.',
      'Beware of scam locksmiths — use one with real reviews and a local address.',
      'After getting in, immediately make a spare key.',
    ],
  },
];

const CRISIS_LINES = [
  {
    id: 'suicide',
    title: '988 Suicide & Crisis Lifeline',
    number: '988',
    description: 'Call or text 24/7. Free, confidential.',
  },
  {
    id: 'crisis-text',
    title: 'Crisis Text Line',
    number: 'Text HOME to 741741',
    description: 'Free 24/7 text support.',
  },
  {
    id: 'domestic',
    title: 'National Domestic Violence Hotline',
    number: '1-800-799-7233',
    description: '24/7 support for abuse situations.',
  },
];

export default function EmergencyScreen() {
  const [expanded, setExpanded] = React.useState(null);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <Ionicons name="warning" size={32} color={COLORS.red} />
          <Text style={styles.title}>Emergency Mode</Text>
          <Text style={styles.subtitle}>
            Quick step-by-step guides for urgent situations.{'\n'}Stay calm. You got this.
          </Text>
        </View>

        {/* Emergency Cards */}
        {EMERGENCIES.map((emergency) => (
          <TouchableOpacity
            key={emergency.id}
            style={styles.emergencyCard}
            onPress={() =>
              setExpanded(expanded === emergency.id ? null : emergency.id)
            }
            activeOpacity={0.8}
          >
            <View style={styles.emergencyHeader}>
              <View style={[styles.emergencyIcon, { backgroundColor: emergency.color + '20' }]}>
                <Ionicons name={emergency.icon} size={24} color={emergency.color} />
              </View>
              <Text style={styles.emergencyTitle}>{emergency.title}</Text>
              <Ionicons
                name={expanded === emergency.id ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={COLORS.textMuted}
              />
            </View>
            {expanded === emergency.id && (
              <View style={styles.stepsContainer}>
                {emergency.steps.map((step, index) => (
                  <View key={index} style={styles.stepRow}>
                    <View style={[styles.stepDot, { backgroundColor: emergency.color }]}>
                      <Text style={styles.stepDotText}>{index + 1}</Text>
                    </View>
                    <Text style={styles.stepText}>{step}</Text>
                  </View>
                ))}
              </View>
            )}
          </TouchableOpacity>
        ))}

        {/* Crisis Lines */}
        <Text style={styles.crisisTitle}>Need to Talk to Someone?</Text>
        <Text style={styles.crisisSubtitle}>
          These are free, confidential, and available 24/7.
        </Text>
        {CRISIS_LINES.map((line) => (
          <TouchableOpacity
            key={line.id}
            style={styles.crisisCard}
            onPress={() => {
              if (line.number.startsWith('Text')) {
                Linking.openURL('sms:741741&body=HOME');
              } else {
                Linking.openURL(`tel:${line.number.replace(/-/g, '')}`);
              }
            }}
          >
            <Ionicons name="call-outline" size={20} color={COLORS.green} />
            <View style={styles.crisisInfo}>
              <Text style={styles.crisisName}>{line.title}</Text>
              <Text style={styles.crisisNumber}>{line.number}</Text>
              <Text style={styles.crisisDesc}>{line.description}</Text>
            </View>
          </TouchableOpacity>
        ))}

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
  title: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    marginTop: SPACING.sm,
  },
  subtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
    lineHeight: 22,
  },
  emergencyCard: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emergencyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  emergencyIcon: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emergencyTitle: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  stepsContainer: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepDotText: {
    color: '#fff',
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.bold,
  },
  stepText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.text,
    lineHeight: 22,
  },
  crisisTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    marginTop: SPACING.lg,
    marginBottom: SPACING.xs,
  },
  crisisSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  crisisCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.green + '30',
    gap: SPACING.md,
  },
  crisisInfo: {
    flex: 1,
  },
  crisisName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  crisisNumber: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: COLORS.green,
    marginTop: 2,
  },
  crisisDesc: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});
