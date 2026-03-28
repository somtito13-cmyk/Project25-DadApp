import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { useAuth } from '../contexts/AuthContext';
import { getGuardianLinks } from '../services/profile';
import { getProgress } from '../services/progress';

function KidCard({ link, kidProgress }) {
  const kid = link.youth;
  const progress = kidProgress || {};

  return (
    <View style={styles.kidCard}>
      <View style={styles.kidHeader}>
        <View style={styles.kidAvatar}>
          <Text style={styles.kidAvatarText}>
            {(kid.name || '?')[0].toUpperCase()}
          </Text>
        </View>
        <View style={styles.kidInfo}>
          <Text style={styles.kidName}>{kid.name || 'Child'}</Text>
          <Text style={styles.kidAge}>
            {kid.age ? `Age ${kid.age}` : ''}
            {link.status === 'pending' ? ' · Pending Approval' : ''}
          </Text>
        </View>
        <View style={[styles.statusDot, link.status === 'active' ? styles.statusActive : styles.statusPending]} />
      </View>

      {link.status === 'active' && (
        <View style={styles.kidStats}>
          <View style={styles.kidStat}>
            <Ionicons name="flash" size={16} color={COLORS.amber} />
            <Text style={styles.kidStatValue}>{progress.xp || 0}</Text>
            <Text style={styles.kidStatLabel}>XP</Text>
          </View>
          <View style={styles.kidStat}>
            <Ionicons name="flame" size={16} color={COLORS.orange} />
            <Text style={styles.kidStatValue}>{progress.streak_current || 0}</Text>
            <Text style={styles.kidStatLabel}>Streak</Text>
          </View>
          <View style={styles.kidStat}>
            <Ionicons name="checkmark-done" size={16} color={COLORS.green} />
            <Text style={styles.kidStatValue}>{(progress.completed_lessons || []).length}</Text>
            <Text style={styles.kidStatLabel}>Lessons</Text>
          </View>
          <View style={styles.kidStat}>
            <Ionicons name="ribbon" size={16} color={COLORS.indigo} />
            <Text style={styles.kidStatValue}>Lv {progress.level || 1}</Text>
            <Text style={styles.kidStatLabel}>Level</Text>
          </View>
        </View>
      )}
    </View>
  );
}

export default function GuardianDashboardScreen({ navigation }) {
  const { user, profile } = useAuth();
  const [links, setLinks] = useState([]);
  const [kidProgressMap, setKidProgressMap] = useState({});
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!user) return;

    try {
      const guardianLinks = await getGuardianLinks(user.id, 'guardian');
      setLinks(guardianLinks);

      // Load progress for each linked kid
      const progressMap = {};
      for (const link of guardianLinks.filter((l) => l.status === 'active')) {
        try {
          const p = await getProgress(link.youth_id);
          progressMap[link.youth_id] = p;
        } catch {
          // skip
        }
      }
      setKidProgressMap(progressMap);
    } catch (err) {
      console.warn('Failed to load guardian data:', err);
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

  const activeKids = links.filter((l) => l.status === 'active');
  const pendingLinks = links.filter((l) => l.status === 'pending');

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
          <Text style={styles.greeting}>
            Hey, {profile?.name || 'there'} 👋
          </Text>
          <Text style={styles.subGreeting}>Here's how your kids are doing.</Text>
        </View>

        {/* Summary Stats */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Ionicons name="people" size={24} color={COLORS.primary} />
            <Text style={styles.summaryValue}>{activeKids.length}</Text>
            <Text style={styles.summaryLabel}>Kids Linked</Text>
          </View>
          <View style={styles.summaryCard}>
            <Ionicons name="notifications" size={24} color={COLORS.amber} />
            <Text style={styles.summaryValue}>{pendingLinks.length}</Text>
            <Text style={styles.summaryLabel}>Pending</Text>
          </View>
          <View style={styles.summaryCard}>
            <Ionicons name="shield-checkmark" size={24} color={COLORS.green} />
            <Text style={styles.summaryValue}>Safe</Text>
            <Text style={styles.summaryLabel}>All Clear</Text>
          </View>
        </View>

        {/* Pending Approvals */}
        {pendingLinks.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Pending Approvals</Text>
            {pendingLinks.map((link) => (
              <View key={link.id} style={styles.pendingCard}>
                <Ionicons name="time-outline" size={20} color={COLORS.amber} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.pendingText}>
                    Connection request for {link.youth?.name || 'a youth'}
                  </Text>
                  <Text style={styles.pendingSubtext}>Waiting for your approval</Text>
                </View>
                <TouchableOpacity style={styles.approveBtn}>
                  <Text style={styles.approveBtnText}>Review</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* My Kids */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>My Kids</Text>
            <TouchableOpacity style={styles.addKidBtn}>
              <Ionicons name="add-circle-outline" size={20} color={COLORS.primary} />
              <Text style={styles.addKidText}>Add Child</Text>
            </TouchableOpacity>
          </View>

          {links.length === 0 && !loading ? (
            <View style={styles.emptyState}>
              <Ionicons name="people-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No kids linked yet</Text>
              <Text style={styles.emptyDesc}>
                Add your child to see their progress, approve connections, and manage their experience.
              </Text>
              <TouchableOpacity style={styles.emptyButton}>
                <Text style={styles.emptyButtonText}>Link a Child</Text>
              </TouchableOpacity>
            </View>
          ) : (
            links.map((link) => (
              <KidCard
                key={link.id}
                link={link}
                kidProgress={kidProgressMap[link.youth_id]}
              />
            ))
          )}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => navigation.navigate('Explore')}
            >
              <Ionicons name="search-outline" size={24} color={COLORS.primary} />
              <Text style={styles.actionTitle}>Find Programs</Text>
              <Text style={styles.actionDesc}>Browse local youth programs</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard}>
              <Ionicons name="chatbox-outline" size={24} color={COLORS.green} />
              <Text style={styles.actionTitle}>Messages</Text>
              <Text style={styles.actionDesc}>Chat with mentors & orgs</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard}>
              <Ionicons name="shield-outline" size={24} color={COLORS.indigo} />
              <Text style={styles.actionTitle}>Safety Settings</Text>
              <Text style={styles.actionDesc}>Manage permissions</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard}>
              <Ionicons name="trending-up-outline" size={24} color={COLORS.amber} />
              <Text style={styles.actionTitle}>Progress Report</Text>
              <Text style={styles.actionDesc}>View detailed stats</Text>
            </TouchableOpacity>
          </View>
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
  summaryRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryValue: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
  },
  summaryLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  addKidBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: SPACING.md,
  },
  addKidText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: FONTS.weights.medium,
  },
  kidCard: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  kidHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  kidAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kidAvatarText: {
    color: '#fff',
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
  },
  kidInfo: {
    flex: 1,
  },
  kidName: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  kidAge: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusActive: {
    backgroundColor: COLORS.green,
  },
  statusPending: {
    backgroundColor: COLORS.amber,
  },
  kidStats: {
    flexDirection: 'row',
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.sm,
  },
  kidStat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  kidStatValue: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
  },
  kidStatLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
  },
  pendingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.amber + '10',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.amber + '30',
    gap: SPACING.md,
  },
  pendingText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text,
    fontWeight: FONTS.weights.medium,
  },
  pendingSubtext: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  approveBtn: {
    backgroundColor: COLORS.amber,
    borderRadius: RADIUS.sm,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
  },
  approveBtnText: {
    color: '#fff',
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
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
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  actionCard: {
    width: '48%',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  actionTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
    marginTop: SPACING.sm,
  },
  actionDesc: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});
