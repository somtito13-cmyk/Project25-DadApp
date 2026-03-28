// DadApp — Sponsor Dashboard Screen
// Main view for sponsors: impact stats, active sponsorships, recent activity
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { useAuth } from '../contexts/AuthContext';
import { getSponsorships, getSponsorshipStats, getSponsorshipLedger } from '../services/sponsorship';

function StatCard({ icon, color, value, label }) {
  return (
    <View style={styles.statCard}>
      <Ionicons name={icon} size={24} color={color} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function SponsorshipCard({ sponsorship }) {
  const typeLabel = sponsorship.type === 'monthly' ? 'Monthly' : 'One-time';
  const targetLabel =
    sponsorship.target_type === 'gear'
      ? "Kid's Gear"
      : sponsorship.target_type === 'program'
        ? 'Program'
        : 'General Fund';

  const statusColor =
    sponsorship.status === 'active'
      ? COLORS.green
      : sponsorship.status === 'completed'
        ? COLORS.primary
        : COLORS.textMuted;

  const targetIcon =
    sponsorship.target_type === 'gear'
      ? 'shirt-outline'
      : sponsorship.target_type === 'program'
        ? 'school-outline'
        : 'heart-outline';

  return (
    <View style={styles.sponsorshipCard}>
      <View style={styles.sponsorshipHeader}>
        <View style={[styles.sponsorshipIcon, { backgroundColor: statusColor + '20' }]}>
          <Ionicons name={targetIcon} size={20} color={statusColor} />
        </View>
        <View style={styles.sponsorshipInfo}>
          <Text style={styles.sponsorshipTarget}>{targetLabel}</Text>
          <Text style={styles.sponsorshipMeta}>
            {typeLabel} &middot; ${sponsorship.amount}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusColor + '20' }]}>
          <Text style={[styles.statusBadgeText, { color: statusColor }]}>
            {sponsorship.status}
          </Text>
        </View>
      </View>
    </View>
  );
}

function LedgerEntry({ entry }) {
  const isPayment = entry.type === 'payment';
  return (
    <View style={styles.ledgerRow}>
      <View style={[styles.ledgerDot, { backgroundColor: isPayment ? COLORS.green : COLORS.primary }]} />
      <View style={styles.ledgerInfo}>
        <Text style={styles.ledgerDesc}>{entry.description}</Text>
        <Text style={styles.ledgerDate}>
          {new Date(entry.created_at).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
        </Text>
      </View>
      <Text style={[styles.ledgerAmount, { color: isPayment ? COLORS.green : COLORS.text }]}>
        ${entry.amount}
      </Text>
    </View>
  );
}

export default function SponsorDashboardScreen({ navigation }) {
  const { user, profile } = useAuth();
  const [sponsorships, setSponsorships] = useState([]);
  const [stats, setStats] = useState({ totalDonated: 0, activeSponsorships: 0, kidsImpacted: 0 });
  const [recentActivity, setRecentActivity] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!user) return;

    try {
      const [sponsorData, statsData] = await Promise.all([
        getSponsorships(user.id),
        getSponsorshipStats(user.id),
      ]);

      setSponsorships(sponsorData);
      setStats(statsData);

      // Load recent ledger entries from the most recent sponsorships
      const ledgerEntries = [];
      for (const s of sponsorData.slice(0, 5)) {
        try {
          const entries = await getSponsorshipLedger(s.id);
          ledgerEntries.push(...entries);
        } catch {
          // skip
        }
      }
      // Sort by date and take the 5 most recent
      ledgerEntries.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      setRecentActivity(ledgerEntries.slice(0, 5));
    } catch (err) {
      console.warn('Failed to load sponsor data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadData);
    return unsubscribe;
  }, [navigation, loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  const hasSponsorships = sponsorships.length > 0;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.greeting}>Hey, {profile?.name || 'there'}</Text>
          <Text style={styles.subGreeting}>Your generosity makes a difference.</Text>
        </View>

        {/* Impact Stats */}
        <View style={styles.statsRow}>
          <StatCard
            icon="wallet-outline"
            color={COLORS.green}
            value={`$${stats.totalDonated.toLocaleString()}`}
            label="Total Donated"
          />
          <StatCard
            icon="heart-outline"
            color={COLORS.primary}
            value={stats.activeSponsorships}
            label="Active"
          />
          <StatCard
            icon="people-outline"
            color={COLORS.amber}
            value={stats.kidsImpacted}
            label="Kids Impacted"
          />
        </View>

        {/* Your Sponsorships */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Sponsorships</Text>
          {hasSponsorships ? (
            sponsorships.map((s) => <SponsorshipCard key={s.id} sponsorship={s} />)
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="heart-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No sponsorships yet</Text>
              <Text style={styles.emptyDesc}>
                Make your first donation to help a kid get the gear or program access they need.
              </Text>
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={() => navigation.navigate('SponsorBrowse')}
              >
                <Text style={styles.emptyButtonText}>Browse Opportunities</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Recent Activity */}
        {recentActivity.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <View style={styles.ledgerCard}>
              {recentActivity.map((entry, i) => (
                <React.Fragment key={entry.id || i}>
                  <LedgerEntry entry={entry} />
                  {i < recentActivity.length - 1 && <View style={styles.ledgerDivider} />}
                </React.Fragment>
              ))}
            </View>
          </View>
        )}

        {/* Sponsor More CTA */}
        <TouchableOpacity
          style={styles.ctaButton}
          onPress={() => navigation.navigate('SponsorBrowse')}
        >
          <Ionicons name="add-circle-outline" size={20} color="#fff" />
          <Text style={styles.ctaButtonText}>Sponsor More</Text>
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
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    marginBottom: SPACING.lg,
  },
  greeting: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
  },
  subGreeting: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statValue: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
  },
  statLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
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
  sponsorshipCard: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sponsorshipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  sponsorshipIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sponsorshipInfo: {
    flex: 1,
  },
  sponsorshipTarget: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  sponsorshipMeta: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  statusBadge: {
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
  },
  statusBadgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.semibold,
    textTransform: 'capitalize',
  },
  ledgerCard: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  ledgerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  ledgerInfo: {
    flex: 1,
  },
  ledgerDesc: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text,
  },
  ledgerDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  ledgerAmount: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
  },
  ledgerDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.xs,
  },
  emptyState: {
    alignItems: 'center',
    padding: SPACING.xl,
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  emptyDesc: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: SPACING.xs,
    lineHeight: 20,
  },
  emptyButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.md,
  },
  emptyButtonText: {
    color: '#fff',
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
  },
  ctaButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  ctaButtonText: {
    color: '#fff',
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
  },
});
