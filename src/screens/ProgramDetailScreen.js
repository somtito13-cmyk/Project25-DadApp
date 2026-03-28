import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Linking,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { getProgram, saveProgram, unsaveProgram, isProgramSaved } from '../services/programs';
import { useAuth } from '../contexts/AuthContext';

const CATEGORY_COLORS = {
  Sports: '#EF4444',
  Outdoor: '#10B981',
  Trades: '#F59E0B',
  Mentorship: '#6366F1',
  Academic: '#3B82F6',
  Arts: '#EC4899',
  'Life Skills': '#8B5CF6',
  Other: '#64748B',
};

export default function ProgramDetailScreen({ route }) {
  const { programId } = route.params;
  const { user } = useAuth();
  const [program, setProgram] = useState(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await getProgram(programId);
        setProgram(data);
        if (user) {
          const isSaved = await isProgramSaved(user.id, programId);
          setSaved(isSaved);
        }
      } catch (err) {
        console.warn('Failed to load program:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, [programId, user]);

  const toggleSave = async () => {
    if (!user) {
      Alert.alert('Account Required', 'Create an account to save programs.');
      return;
    }
    try {
      if (saved) {
        await unsaveProgram(user.id, programId);
        setSaved(false);
      } else {
        await saveProgram(user.id, programId);
        setSaved(true);
      }
    } catch (err) {
      console.warn('Failed to toggle save:', err);
    }
  };

  if (loading || !program) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const catColor = CATEGORY_COLORS[program.category] || COLORS.primary;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Category Banner */}
        <View style={[styles.banner, { backgroundColor: catColor + '15' }]}>
          <View style={[styles.catBadge, { backgroundColor: catColor + '30' }]}>
            <Text style={[styles.catText, { color: catColor }]}>{program.category}</Text>
          </View>
          <Text style={styles.title}>{program.name}</Text>
          {program.featured && (
            <View style={styles.featuredBadge}>
              <Ionicons name="star" size={14} color={COLORS.amber} />
              <Text style={styles.featuredText}>Featured Program</Text>
            </View>
          )}
        </View>

        {/* Quick Info Row */}
        <View style={styles.infoRow}>
          <View style={styles.infoChip}>
            <Ionicons name="people-outline" size={16} color={COLORS.textSecondary} />
            <Text style={styles.infoText}>Ages {program.age_min}-{program.age_max}</Text>
          </View>
          <View style={[styles.infoChip, { backgroundColor: program.cost === 'free' ? '#10B981' + '20' : COLORS.bgElevated }]}>
            <Ionicons name="cash-outline" size={16} color={program.cost === 'free' ? '#10B981' : COLORS.textSecondary} />
            <Text style={[styles.infoText, program.cost === 'free' && { color: '#10B981' }]}>
              {program.cost === 'free' ? 'Free' : program.cost === 'low' ? 'Low Cost' : 'Paid'}
              {program.cost_amount ? ` — $${program.cost_amount}` : ''}
            </Text>
          </View>
          {program.financial_aid && (
            <View style={[styles.infoChip, { backgroundColor: '#6366F1' + '20' }]}>
              <Ionicons name="heart-outline" size={16} color="#6366F1" />
              <Text style={[styles.infoText, { color: '#6366F1' }]}>Financial Aid</Text>
            </View>
          )}
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.description}>{program.description}</Text>
        </View>

        {/* Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Details</Text>

          {program.location_address && (
            <TouchableOpacity
              style={styles.detailRow}
              onPress={() => Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(program.location_address)}`)}
            >
              <Ionicons name="location-outline" size={20} color={catColor} />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Location</Text>
                <Text style={styles.detailValue}>{program.location_address}</Text>
              </View>
              <Ionicons name="open-outline" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}

          {program.schedule && (
            <View style={styles.detailRow}>
              <Ionicons name="calendar-outline" size={20} color={catColor} />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Schedule</Text>
                <Text style={styles.detailValue}>{program.schedule}</Text>
              </View>
            </View>
          )}

          {program.contact_phone && (
            <TouchableOpacity
              style={styles.detailRow}
              onPress={() => Linking.openURL(`tel:${program.contact_phone.replace(/[^0-9+]/g, '')}`)}
            >
              <Ionicons name="call-outline" size={20} color={catColor} />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Phone</Text>
                <Text style={styles.detailValue}>{program.contact_phone}</Text>
              </View>
              <Ionicons name="open-outline" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}

          {program.contact_email && (
            <TouchableOpacity
              style={styles.detailRow}
              onPress={() => Linking.openURL(`mailto:${program.contact_email}`)}
            >
              <Ionicons name="mail-outline" size={20} color={catColor} />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Email</Text>
                <Text style={styles.detailValue}>{program.contact_email}</Text>
              </View>
              <Ionicons name="open-outline" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.actions}>
          {program.website_url && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: catColor }]}
              onPress={() => Linking.openURL(program.website_url)}
            >
              <Ionicons name="globe-outline" size={20} color="#fff" />
              <Text style={styles.actionButtonText}>Visit Website</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.actionButton, styles.saveButton, saved && styles.savedButton]}
            onPress={toggleSave}
          >
            <Ionicons
              name={saved ? 'bookmark' : 'bookmark-outline'}
              size={20}
              color={saved ? COLORS.primary : COLORS.text}
            />
            <Text style={[styles.saveButtonText, saved && { color: COLORS.primary }]}>
              {saved ? 'Saved' : 'Save Program'}
            </Text>
          </TouchableOpacity>
        </View>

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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: COLORS.textMuted,
    fontSize: FONTS.sizes.md,
  },
  banner: {
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  catBadge: {
    borderRadius: RADIUS.full,
    paddingVertical: 4,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
  },
  catText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
  },
  title: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    textAlign: 'center',
  },
  featuredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: SPACING.sm,
  },
  featuredText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.amber,
    fontWeight: FONTS.weights.medium,
  },
  infoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  infoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgElevated,
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    gap: 4,
  },
  infoText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  description: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    lineHeight: 26,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.md,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text,
    lineHeight: 20,
  },
  actions: {
    gap: SPACING.sm,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
  },
  saveButton: {
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  savedButton: {
    borderColor: COLORS.primary + '40',
    backgroundColor: COLORS.primary + '10',
  },
  saveButtonText: {
    color: COLORS.text,
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
  },
});
