// DadApp — Portfolio Screen
// View and share your Life Skills Portfolio
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { useAuth } from '../contexts/AuthContext';
import { getPortfolioData, generatePortfolioHTML } from '../services/portfolio';

export default function PortfolioScreen({ navigation }) {
  const { user, profile } = useAuth();
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showWebView, setShowWebView] = useState(false);
  const [htmlContent, setHtmlContent] = useState('');

  const loadPortfolio = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const data = await getPortfolioData(user.id);
      setPortfolio(data);
    } catch (err) {
      console.warn('Failed to load portfolio:', err);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadPortfolio);
    return unsubscribe;
  }, [navigation, loadPortfolio]);

  const handleShare = async () => {
    if (!portfolio) return;
    try {
      await Share.share({
        title: `${portfolio.name}'s Life Skills Portfolio`,
        message: `Check out my DadApp Life Skills Portfolio!\n\nLevel ${portfolio.level} ${portfolio.levelTitle}\n${portfolio.completedLessons.length} lessons completed\n${portfolio.earnedBadges.length} badges earned\n${portfolio.xp.toLocaleString()} XP\n\nBuilt with DadApp`,
      });
    } catch (err) {
      console.warn('Share error:', err);
    }
  };

  const handleExportPDF = () => {
    if (!portfolio) return;
    const html = generatePortfolioHTML(portfolio);
    setHtmlContent(html);
    setShowWebView(true);
  };

  // ─── WebView for PDF export ───
  if (showWebView) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.webViewHeader}>
          <TouchableOpacity
            style={styles.webViewBack}
            onPress={() => setShowWebView(false)}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
            <Text style={styles.webViewBackText}>Back</Text>
          </TouchableOpacity>
          <Text style={styles.webViewTitle}>Portfolio Preview</Text>
          <View style={{ width: 60 }} />
        </View>
        <WebView
          originWhitelist={['*']}
          source={{ html: htmlContent }}
          style={{ flex: 1, backgroundColor: COLORS.bg }}
          scalesPageToFit
        />
      </SafeAreaView>
    );
  }

  // ─── Loading State ───
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading your portfolio...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!portfolio) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Ionicons name="document-text-outline" size={48} color={COLORS.textMuted} />
          <Text style={styles.loadingText}>Unable to load portfolio</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadPortfolio}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* ─── Header ─── */}
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(portfolio.name || '?')[0].toUpperCase()}
            </Text>
          </View>
          <Text style={styles.name}>{portfolio.name}</Text>
          <View style={styles.titleBadge}>
            <Text style={styles.titleText}>{portfolio.levelTitle}</Text>
          </View>
          <Text style={styles.xpText}>
            Level {portfolio.level} &middot; {portfolio.xp.toLocaleString()} XP
          </Text>
        </View>

        {/* ─── Stats Summary ─── */}
        <View style={styles.statsGrid}>
          <StatBox value={portfolio.completedLessons.length} label="Lessons" icon="book-outline" color={COLORS.primary} />
          <StatBox value={portfolio.xp.toLocaleString()} label="Total XP" icon="flash-outline" color={COLORS.green} />
          <StatBox value={portfolio.streakLongest} label="Best Streak" icon="flame-outline" color={COLORS.orange} />
          <StatBox value={portfolio.earnedBadges.length} label="Badges" icon="trophy-outline" color={COLORS.amber} />
          <StatBox value={portfolio.totalSessions} label="Sessions" icon="people-outline" color={COLORS.indigo} />
          <StatBox value={`${portfolio.totalHours}h`} label="Total Hours" icon="time-outline" color={COLORS.primary} />
        </View>

        {/* ─── Skills Completed ─── */}
        <Text style={styles.sectionTitle}>Skills Completed</Text>
        {portfolio.completedByTree.length === 0 && (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No skills completed yet. Start your first lesson!</Text>
          </View>
        )}
        {portfolio.completedByTree.map((tree) => (
          <View key={tree.treeId} style={styles.treeCard}>
            <View style={styles.treeHeader}>
              <View style={[styles.treeIconBox, { backgroundColor: tree.treeColor + '20' }]}>
                <Ionicons name={tree.treeIcon} size={20} color={tree.treeColor} />
              </View>
              <View style={styles.treeHeaderInfo}>
                <Text style={styles.treeName}>{tree.treeTitle}</Text>
                <Text style={styles.treeProgress}>
                  {tree.lessons.length} / {tree.totalLessons} completed
                </Text>
              </View>
              <View style={[styles.treePercentBadge, { backgroundColor: tree.treeColor + '20' }]}>
                <Text style={[styles.treePercentText, { color: tree.treeColor }]}>
                  {Math.round((tree.lessons.length / tree.totalLessons) * 100)}%
                </Text>
              </View>
            </View>
            {tree.lessons.map((lesson) => (
              <View key={lesson.id} style={styles.lessonRow}>
                <Ionicons name="checkmark-circle" size={18} color={COLORS.green} />
                <Text style={styles.lessonTitle}>{lesson.title}</Text>
                <Text style={styles.lessonXp}>+{lesson.xp} XP</Text>
              </View>
            ))}
          </View>
        ))}

        {/* ─── Badges Earned ─── */}
        <Text style={styles.sectionTitle}>Badges Earned</Text>
        {portfolio.earnedBadges.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Complete lessons and build streaks to earn badges!</Text>
          </View>
        ) : (
          <View style={styles.badgeGrid}>
            {portfolio.earnedBadges.map((badge) => (
              <View key={badge.id} style={styles.badgeCard}>
                <Ionicons name={badge.icon} size={28} color={COLORS.amber} />
                <Text style={styles.badgeName}>{badge.title}</Text>
                <Text style={styles.badgeDesc}>{badge.description}</Text>
              </View>
            ))}
          </View>
        )}

        {/* ─── Mentor Endorsements ─── */}
        <Text style={styles.sectionTitle}>Mentor Endorsements</Text>
        {portfolio.endorsements.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="ribbon-outline" size={24} color={COLORS.textMuted} style={{ marginBottom: SPACING.xs }} />
            <Text style={styles.emptyText}>
              Endorsements from mentors will appear here. Work with a mentor to earn recognition for your skills.
            </Text>
          </View>
        ) : (
          portfolio.endorsements.map((endorsement) => (
            <View key={endorsement.id} style={styles.endorsementCard}>
              <View style={styles.endorsementHeader}>
                <View style={styles.endorsementMentorRow}>
                  <View style={styles.endorsementAvatar}>
                    <Text style={styles.endorsementAvatarText}>
                      {(endorsement.mentor?.full_name || 'M')[0].toUpperCase()}
                    </Text>
                  </View>
                  <View>
                    <Text style={styles.endorsementMentor}>
                      {endorsement.mentor?.full_name || 'Mentor'}
                    </Text>
                    <Text style={styles.endorsementDate}>
                      {new Date(endorsement.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </Text>
                  </View>
                </View>
                <View style={styles.endorsementSkillBadge}>
                  <Text style={styles.endorsementSkillText}>{endorsement.skill}</Text>
                </View>
              </View>
              {endorsement.comment ? (
                <Text style={styles.endorsementComment}>"{endorsement.comment}"</Text>
              ) : null}
            </View>
          ))
        )}

        {/* ─── Session History ─── */}
        <Text style={styles.sectionTitle}>Session History</Text>
        {portfolio.sessionLogs.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              Mentorship sessions will be logged here by your mentor.
            </Text>
          </View>
        ) : (
          portfolio.sessionLogs.map((session) => (
            <View key={session.id} style={styles.sessionCard}>
              <View style={styles.sessionTopRow}>
                <View style={styles.sessionMentorRow}>
                  <Ionicons name="person-circle-outline" size={20} color={COLORS.primary} />
                  <Text style={styles.sessionMentor}>
                    {session.mentor?.full_name || 'Mentor'}
                  </Text>
                </View>
                <Text style={styles.sessionDate}>
                  {new Date(session.date).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </Text>
              </View>
              <View style={styles.sessionMeta}>
                <View style={styles.sessionDurationBadge}>
                  <Ionicons name="time-outline" size={14} color={COLORS.green} />
                  <Text style={styles.sessionDurationText}>{session.duration_hours}h</Text>
                </View>
                {(session.skills_covered || []).map((skill, i) => (
                  <View key={i} style={styles.sessionChip}>
                    <Text style={styles.sessionChipText}>{skill}</Text>
                  </View>
                ))}
              </View>
              {session.notes ? (
                <Text style={styles.sessionNotes}>{session.notes}</Text>
              ) : null}
            </View>
          ))
        )}

        {/* ─── Bottom Actions ─── */}
        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
            <Ionicons name="share-social-outline" size={20} color="#fff" />
            <Text style={styles.shareButtonText}>Share Portfolio</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.exportButton} onPress={handleExportPDF}>
            <Ionicons name="document-text-outline" size={20} color={COLORS.primary} />
            <Text style={styles.exportButtonText}>Export as PDF</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: SPACING.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Stat Box Component ───

function StatBox({ value, label, icon, color }) {
  return (
    <View style={styles.statBox}>
      <Ionicons name={icon} size={18} color={color} style={{ marginBottom: 4 }} />
      <Text style={styles.statNumber}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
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
    gap: SPACING.md,
  },
  loadingText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    marginTop: SPACING.sm,
  },
  retryText: {
    color: '#fff',
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
  },

  // WebView
  webViewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  webViewBack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  webViewBackText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
    fontWeight: FONTS.weights.medium,
  },
  webViewTitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
    fontWeight: FONTS.weights.semibold,
  },

  // Header
  profileHeader: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
    borderWidth: 3,
    borderColor: COLORS.primaryDark,
  },
  avatarText: {
    color: '#fff',
    fontSize: FONTS.sizes.xxl,
    fontWeight: FONTS.weights.bold,
  },
  name: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
  },
  titleBadge: {
    backgroundColor: COLORS.amber + '20',
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
    marginTop: SPACING.xs,
  },
  titleText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.amber,
  },
  xpText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },

  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  statBox: {
    width: '31%',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statNumber: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
  },
  statLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginTop: 2,
  },

  // Section
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    marginBottom: SPACING.md,
    marginTop: SPACING.sm,
  },

  // Empty
  emptyCard: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  emptyText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },

  // Skills / Tree
  treeCard: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  treeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  treeIconBox: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  treeHeaderInfo: {
    flex: 1,
  },
  treeName: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  treeProgress: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
  },
  treePercentBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  treePercentText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.semibold,
  },
  lessonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingLeft: SPACING.xs,
    gap: SPACING.sm,
  },
  lessonTitle: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.text,
  },
  lessonXp: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.green,
  },

  // Badges
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  badgeCard: {
    width: '48%',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.amber + '30',
  },
  badgeName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
  badgeDesc: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 2,
  },

  // Endorsements
  endorsementCard: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  endorsementHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  endorsementMentorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  endorsementAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endorsementAvatarText: {
    color: COLORS.text,
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.bold,
  },
  endorsementMentor: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  endorsementDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
  },
  endorsementSkillBadge: {
    backgroundColor: COLORS.primary + '20',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  endorsementSkillText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.medium,
    color: COLORS.primary,
  },
  endorsementComment: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    lineHeight: 20,
  },

  // Sessions
  sessionCard: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sessionTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  sessionMentorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  sessionMentor: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  sessionDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
  },
  sessionMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  sessionDurationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.green + '15',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  sessionDurationText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.green,
  },
  sessionChip: {
    backgroundColor: COLORS.bgElevated,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  sessionChipText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textSecondary,
  },
  sessionNotes: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
    lineHeight: 20,
  },

  // Actions
  actionsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.lg,
  },
  shareButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
  },
  shareButtonText: {
    color: '#fff',
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
  },
  exportButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.bgCard,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.primary + '40',
  },
  exportButtonText: {
    color: COLORS.primary,
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
  },
});
