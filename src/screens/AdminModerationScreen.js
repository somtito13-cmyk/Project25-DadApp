// DadApp — Admin Moderation Panel
// Reports, Users, and Programs management for admin users
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Alert,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../services/supabase';

// ============================================================
// HELPERS
// ============================================================

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getStatusColor(status) {
  switch (status) {
    case 'pending':
      return COLORS.warning;
    case 'reviewed':
      return COLORS.primary;
    case 'resolved':
      return COLORS.success;
    case 'dismissed':
      return COLORS.textMuted;
    default:
      return COLORS.textSecondary;
  }
}

function getRoleBadge(role) {
  switch (role) {
    case 'admin':
      return { label: 'Admin', color: COLORS.red };
    case 'mentor':
      return { label: 'Mentor', color: COLORS.green };
    case 'guardian':
      return { label: 'Guardian', color: COLORS.indigo };
    case 'youth':
      return { label: 'Youth', color: COLORS.amber };
    default:
      return { label: role || 'User', color: COLORS.textMuted };
  }
}

// ============================================================
// TAB CONSTANTS
// ============================================================

const TABS = [
  { key: 'reports', label: 'Reports', icon: 'flag' },
  { key: 'users', label: 'Users', icon: 'people' },
  { key: 'programs', label: 'Programs', icon: 'calendar' },
];

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function AdminModerationScreen({ navigation }) {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState('reports');

  // Gate: only admins can see this screen
  if (!profile?.is_admin) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.accessDenied}>
          <Ionicons name="lock-closed" size={64} color={COLORS.textMuted} />
          <Text style={styles.accessDeniedTitle}>Access Denied</Text>
          <Text style={styles.accessDeniedText}>
            You do not have admin privileges to view this screen.
          </Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Ionicons name="shield-checkmark" size={24} color={COLORS.red} />
        <Text style={styles.headerTitle}>Admin Panel</Text>
      </View>

      {/* Stats Banner */}
      <StatsBar />

      {/* Tabs */}
      <View style={styles.tabBar}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Ionicons
              name={tab.icon}
              size={18}
              color={activeTab === tab.key ? COLORS.primary : COLORS.textMuted}
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === tab.key && styles.tabLabelActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Tab Content */}
      {activeTab === 'reports' && <ReportsTab />}
      {activeTab === 'users' && <UsersTab navigation={navigation} />}
      {activeTab === 'programs' && <ProgramsTab />}
    </SafeAreaView>
  );
}

// ============================================================
// STATS BAR
// ============================================================

function StatsBar() {
  const [stats, setStats] = useState({
    pendingReports: 0,
    totalUsers: 0,
    totalPrograms: 0,
  });

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [reportsRes, usersRes, programsRes] = await Promise.all([
        supabase
          .from('message_reports')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'pending'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('programs').select('*', { count: 'exact', head: true }),
      ]);

      setStats({
        pendingReports: reportsRes.count || 0,
        totalUsers: usersRes.count || 0,
        totalPrograms: programsRes.count || 0,
      });
    } catch (err) {
      console.warn('Failed to load stats:', err);
    }
  };

  return (
    <View style={styles.statsBar}>
      <View style={styles.statItem}>
        <Text style={[styles.statNumber, { color: COLORS.warning }]}>
          {stats.pendingReports}
        </Text>
        <Text style={styles.statLabel}>Pending</Text>
      </View>
      <View style={styles.statDivider} />
      <View style={styles.statItem}>
        <Text style={[styles.statNumber, { color: COLORS.primary }]}>
          {stats.totalUsers}
        </Text>
        <Text style={styles.statLabel}>Users</Text>
      </View>
      <View style={styles.statDivider} />
      <View style={styles.statItem}>
        <Text style={[styles.statNumber, { color: COLORS.green }]}>
          {stats.totalPrograms}
        </Text>
        <Text style={styles.statLabel}>Programs</Text>
      </View>
    </View>
  );
}

// ============================================================
// REPORTS TAB
// ============================================================

function ReportsTab() {
  const [reports, setReports] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  const loadReports = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('message_reports')
        .select(`
          *,
          reporter:reporter_id ( id, display_name, avatar_url ),
          reported_user:reported_user_id ( id, display_name, avatar_url )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReports(data || []);
    } catch (err) {
      console.warn('Failed to load reports:', err);
    }
  }, []);

  useEffect(() => {
    loadReports().then(() => setIsLoading(false));
  }, [loadReports]);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadReports();
    setIsRefreshing(false);
  }, [loadReports]);

  const updateReportStatus = async (reportId, newStatus) => {
    try {
      const { error } = await supabase
        .from('message_reports')
        .update({
          status: newStatus,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', reportId);

      if (error) throw error;

      setReports((prev) =>
        prev.map((r) =>
          r.id === reportId
            ? { ...r, status: newStatus, reviewed_at: new Date().toISOString() }
            : r
        )
      );
    } catch (err) {
      Alert.alert('Error', 'Failed to update report status');
    }
  };

  const confirmAction = (reportId, action) => {
    Alert.alert(
      `${action === 'resolved' ? 'Resolve' : 'Dismiss'} Report`,
      `Are you sure you want to ${action === 'resolved' ? 'resolve' : 'dismiss'} this report?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: action === 'dismissed' ? 'destructive' : 'default',
          onPress: () => updateReportStatus(reportId, action),
        },
      ]
    );
  };

  const renderReport = ({ item }) => {
    const isExpanded = expandedId === item.id;
    const statusColor = getStatusColor(item.status);

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => setExpandedId(isExpanded ? null : item.id)}
        activeOpacity={0.7}
      >
        {/* Report Header */}
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <Ionicons name="flag" size={16} color={COLORS.red} />
            <Text style={styles.cardTitle} numberOfLines={1}>
              Report #{item.id?.slice(0, 8)}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusColor + '20' }]}>
            <Text style={[styles.statusText, { color: statusColor }]}>
              {item.status}
            </Text>
          </View>
        </View>

        {/* Reporter info */}
        <Text style={styles.cardSubtext}>
          Reported by: {item.reporter?.display_name || 'Unknown'}
        </Text>
        <Text style={styles.cardSubtext}>
          Against: {item.reported_user?.display_name || 'Unknown'}
        </Text>
        <Text style={styles.cardMeta}>{formatDate(item.created_at)}</Text>

        {/* Expanded Details */}
        {isExpanded && (
          <View style={styles.expandedSection}>
            {/* Reason */}
            {item.reason && (
              <View style={styles.detailBlock}>
                <Text style={styles.detailLabel}>Reason</Text>
                <Text style={styles.detailText}>{item.reason}</Text>
              </View>
            )}

            {/* Reported Message */}
            {item.message_content && (
              <View style={styles.detailBlock}>
                <Text style={styles.detailLabel}>Reported Message</Text>
                <View style={styles.messagePreview}>
                  <Text style={styles.messagePreviewText}>
                    {item.message_content}
                  </Text>
                </View>
              </View>
            )}

            {/* Actions */}
            {item.status === 'pending' && (
              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={[styles.actionButton, styles.resolveButton]}
                  onPress={() => confirmAction(item.id, 'resolved')}
                >
                  <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
                  <Text style={[styles.actionButtonText, { color: COLORS.success }]}>
                    Resolve
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.dismissButton]}
                  onPress={() => confirmAction(item.id, 'dismissed')}
                >
                  <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
                  <Text style={[styles.actionButtonText, { color: COLORS.textMuted }]}>
                    Dismiss
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {item.status !== 'pending' && item.reviewed_at && (
              <Text style={styles.reviewedMeta}>
                Reviewed: {formatDate(item.reviewed_at)}
              </Text>
            )}
          </View>
        )}

        {/* Expand indicator */}
        <Ionicons
          name={isExpanded ? 'chevron-up' : 'chevron-down'}
          size={16}
          color={COLORS.textMuted}
          style={styles.expandIcon}
        />
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <FlatList
      data={reports}
      keyExtractor={(item) => item.id}
      renderItem={renderReport}
      contentContainerStyle={
        reports.length === 0 ? styles.emptyList : styles.listContent
      }
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Ionicons name="checkmark-circle-outline" size={64} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No Reports</Text>
          <Text style={styles.emptySubtext}>
            All clear! No message reports to review.
          </Text>
        </View>
      }
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          tintColor={COLORS.primary}
          colors={[COLORS.primary]}
          progressBackgroundColor={COLORS.bgCard}
        />
      }
    />
  );
}

// ============================================================
// USERS TAB
// ============================================================

function UsersTab({ navigation }) {
  const [users, setUsers] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const loadUsers = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, display_name, email, role, is_admin, is_suspended, avatar_url, created_at')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers(data || []);
      setFiltered(data || []);
    } catch (err) {
      console.warn('Failed to load users:', err);
    }
  }, []);

  useEffect(() => {
    loadUsers().then(() => setIsLoading(false));
  }, [loadUsers]);

  // Filter by search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFiltered(users);
      return;
    }
    const q = searchQuery.toLowerCase();
    setFiltered(
      users.filter(
        (u) =>
          (u.display_name || '').toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q) ||
          (u.role || '').toLowerCase().includes(q)
      )
    );
  }, [searchQuery, users]);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadUsers();
    setIsRefreshing(false);
  }, [loadUsers]);

  const toggleSuspend = async (userId, currentlySuspended) => {
    const action = currentlySuspended ? 'unsuspend' : 'suspend';
    Alert.alert(
      `${currentlySuspended ? 'Unsuspend' : 'Suspend'} User`,
      `Are you sure you want to ${action} this user?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: currentlySuspended ? 'default' : 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('profiles')
                .update({ is_suspended: !currentlySuspended })
                .eq('id', userId);

              if (error) throw error;

              setUsers((prev) =>
                prev.map((u) =>
                  u.id === userId ? { ...u, is_suspended: !currentlySuspended } : u
                )
              );
            } catch (err) {
              Alert.alert('Error', 'Failed to update user');
            }
          },
        },
      ]
    );
  };

  const toggleAdmin = async (userId, currentlyAdmin) => {
    const action = currentlyAdmin ? 'remove admin' : 'grant admin';
    Alert.alert(
      `${currentlyAdmin ? 'Remove Admin' : 'Grant Admin'}`,
      `Are you sure you want to ${action} for this user?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('profiles')
                .update({ is_admin: !currentlyAdmin })
                .eq('id', userId);

              if (error) throw error;

              setUsers((prev) =>
                prev.map((u) =>
                  u.id === userId ? { ...u, is_admin: !currentlyAdmin } : u
                )
              );
            } catch (err) {
              Alert.alert('Error', 'Failed to update admin status');
            }
          },
        },
      ]
    );
  };

  const renderUser = ({ item }) => {
    const badge = getRoleBadge(item.role);

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <View style={styles.userAvatar}>
              <Text style={styles.userAvatarText}>
                {(item.display_name || '?')
                  .split(' ')
                  .map((w) => w[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2)}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {item.display_name || 'Unknown'}
              </Text>
              <Text style={styles.cardSubtext} numberOfLines={1}>
                {item.email || 'No email'}
              </Text>
            </View>
          </View>
        </View>

        {/* Badges row */}
        <View style={styles.badgeRow}>
          <View style={[styles.roleBadge, { backgroundColor: badge.color + '20' }]}>
            <Text style={[styles.roleBadgeText, { color: badge.color }]}>
              {badge.label}
            </Text>
          </View>
          {item.is_admin && (
            <View style={[styles.roleBadge, { backgroundColor: COLORS.red + '20' }]}>
              <Ionicons name="shield" size={12} color={COLORS.red} />
              <Text style={[styles.roleBadgeText, { color: COLORS.red }]}>Admin</Text>
            </View>
          )}
          {item.is_suspended && (
            <View style={[styles.roleBadge, { backgroundColor: COLORS.error + '20' }]}>
              <Ionicons name="ban" size={12} color={COLORS.error} />
              <Text style={[styles.roleBadgeText, { color: COLORS.error }]}>
                Suspended
              </Text>
            </View>
          )}
        </View>

        <Text style={styles.cardMeta}>Joined: {formatDate(item.created_at)}</Text>

        {/* Actions */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[
              styles.actionButton,
              item.is_suspended ? styles.resolveButton : styles.suspendButton,
            ]}
            onPress={() => toggleSuspend(item.id, item.is_suspended)}
          >
            <Ionicons
              name={item.is_suspended ? 'checkmark-circle' : 'ban'}
              size={16}
              color={item.is_suspended ? COLORS.success : COLORS.error}
            />
            <Text
              style={[
                styles.actionButtonText,
                { color: item.is_suspended ? COLORS.success : COLORS.error },
              ]}
            >
              {item.is_suspended ? 'Unsuspend' : 'Suspend'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.adminToggleButton]}
            onPress={() => toggleAdmin(item.id, item.is_admin)}
          >
            <Ionicons
              name={item.is_admin ? 'shield-half' : 'shield'}
              size={16}
              color={COLORS.primary}
            />
            <Text style={[styles.actionButtonText, { color: COLORS.primary }]}>
              {item.is_admin ? 'Remove Admin' : 'Make Admin'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {/* Search */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search users..."
          placeholderTextColor={COLORS.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderUser}
        contentContainerStyle={
          filtered.length === 0 ? styles.emptyList : styles.listContent
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={64} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>No Users Found</Text>
            <Text style={styles.emptySubtext}>
              {searchQuery ? 'Try a different search term.' : 'No users in the system.'}
            </Text>
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
            progressBackgroundColor={COLORS.bgCard}
          />
        }
      />
    </View>
  );
}

// ============================================================
// PROGRAMS TAB
// ============================================================

function ProgramsTab() {
  const [programs, setPrograms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadPrograms = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('programs')
        .select(`
          *,
          organizer:organizer_id ( id, display_name )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPrograms(data || []);
    } catch (err) {
      console.warn('Failed to load programs:', err);
    }
  }, []);

  useEffect(() => {
    loadPrograms().then(() => setIsLoading(false));
  }, [loadPrograms]);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadPrograms();
    setIsRefreshing(false);
  }, [loadPrograms]);

  const updateProgramStatus = async (programId, newStatus) => {
    const action = newStatus === 'approved' ? 'approve' : 'reject';
    Alert.alert(
      `${newStatus === 'approved' ? 'Approve' : 'Reject'} Program`,
      `Are you sure you want to ${action} this program?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: newStatus === 'rejected' ? 'destructive' : 'default',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('programs')
                .update({
                  status: newStatus,
                  reviewed_at: new Date().toISOString(),
                })
                .eq('id', programId);

              if (error) throw error;

              setPrograms((prev) =>
                prev.map((p) =>
                  p.id === programId
                    ? { ...p, status: newStatus, reviewed_at: new Date().toISOString() }
                    : p
                )
              );
            } catch (err) {
              Alert.alert('Error', 'Failed to update program');
            }
          },
        },
      ]
    );
  };

  const getProgStatusColor = (status) => {
    switch (status) {
      case 'approved':
        return COLORS.success;
      case 'rejected':
        return COLORS.error;
      case 'pending':
        return COLORS.warning;
      default:
        return COLORS.textMuted;
    }
  };

  const renderProgram = ({ item }) => {
    const statusColor = getProgStatusColor(item.status);

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <Ionicons name="calendar" size={18} color={COLORS.indigo} />
            <Text style={styles.cardTitle} numberOfLines={1}>
              {item.title || 'Untitled Program'}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusColor + '20' }]}>
            <Text style={[styles.statusText, { color: statusColor }]}>
              {item.status || 'pending'}
            </Text>
          </View>
        </View>

        {item.description && (
          <Text style={styles.cardSubtext} numberOfLines={3}>
            {item.description}
          </Text>
        )}

        <Text style={styles.cardMeta}>
          Organizer: {item.organizer?.display_name || 'Unknown'}
        </Text>
        <Text style={styles.cardMeta}>Created: {formatDate(item.created_at)}</Text>

        {/* Sport and schedule info */}
        {item.sport && (
          <View style={styles.badgeRow}>
            <View style={[styles.roleBadge, { backgroundColor: COLORS.indigo + '20' }]}>
              <Text style={[styles.roleBadgeText, { color: COLORS.indigo }]}>
                {item.sport}
              </Text>
            </View>
            {item.age_group && (
              <View
                style={[styles.roleBadge, { backgroundColor: COLORS.amber + '20' }]}
              >
                <Text style={[styles.roleBadgeText, { color: COLORS.amber }]}>
                  {item.age_group}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Actions for pending programs */}
        {(item.status === 'pending' || !item.status) && (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.actionButton, styles.resolveButton]}
              onPress={() => updateProgramStatus(item.id, 'approved')}
            >
              <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
              <Text style={[styles.actionButtonText, { color: COLORS.success }]}>
                Approve
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.dismissButton]}
              onPress={() => updateProgramStatus(item.id, 'rejected')}
            >
              <Ionicons name="close-circle" size={18} color={COLORS.error} />
              <Text style={[styles.actionButtonText, { color: COLORS.error }]}>
                Reject
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <FlatList
      data={programs}
      keyExtractor={(item) => item.id}
      renderItem={renderProgram}
      contentContainerStyle={
        programs.length === 0 ? styles.emptyList : styles.listContent
      }
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Ionicons name="calendar-outline" size={64} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No Programs</Text>
          <Text style={styles.emptySubtext}>
            No programs to review at this time.
          </Text>
        </View>
      }
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          tintColor={COLORS.primary}
          colors={[COLORS.primary]}
          progressBackgroundColor={COLORS.bgCard}
        />
      }
    />
  );
}

// ============================================================
// STYLES
// ============================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },

  // Access Denied
  accessDenied: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  accessDeniedTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    marginTop: SPACING.md,
  },
  accessDeniedText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.sm,
    lineHeight: 22,
  },
  backButton: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
  },
  backButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.sm,
  },
  headerTitle: {
    flex: 1,
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
  },

  // Stats Bar
  statsBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.bgCard,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.heavy,
  },
  statLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: COLORS.border,
  },

  // Tab Bar
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.xs,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.sm,
    gap: SPACING.xs,
  },
  tabActive: {
    backgroundColor: COLORS.bgElevated,
  },
  tabLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium,
    color: COLORS.textMuted,
  },
  tabLabelActive: {
    color: COLORS.primary,
    fontWeight: FONTS.weights.semibold,
  },

  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Lists
  listContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  emptyList: {
    flexGrow: 1,
  },

  // Cards
  card: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
    marginRight: SPACING.sm,
  },
  cardTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
    flex: 1,
  },
  cardSubtext: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  cardMeta: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
  },

  // Status Badge
  statusBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
  },
  statusText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.semibold,
    textTransform: 'capitalize',
  },

  // Role Badges
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
    marginTop: SPACING.sm,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    gap: 4,
  },
  roleBadgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.semibold,
  },

  // User Avatar
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
  },

  // Expanded Report
  expandedSection: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  detailBlock: {
    marginBottom: SPACING.md,
  },
  detailLabel: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: SPACING.xs,
  },
  detailText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text,
    lineHeight: 20,
  },
  messagePreview: {
    backgroundColor: COLORS.bgElevated,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.warning,
  },
  messagePreviewText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  reviewedMeta: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    fontStyle: 'italic',
    marginTop: SPACING.sm,
  },
  expandIcon: {
    alignSelf: 'center',
    marginTop: SPACING.sm,
  },

  // Action Buttons
  actionRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.sm,
    gap: SPACING.xs,
    borderWidth: 1,
  },
  resolveButton: {
    borderColor: COLORS.success + '40',
    backgroundColor: COLORS.success + '10',
  },
  dismissButton: {
    borderColor: COLORS.textMuted + '40',
    backgroundColor: COLORS.textMuted + '10',
  },
  suspendButton: {
    borderColor: COLORS.error + '40',
    backgroundColor: COLORS.error + '10',
  },
  adminToggleButton: {
    borderColor: COLORS.primary + '40',
    backgroundColor: COLORS.primary + '10',
  },
  actionButtonText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
  },

  // Search
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgInput,
    borderRadius: RADIUS.md,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
    paddingVertical: 0,
  },

  // Empty State
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  emptyTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  emptySubtext: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
});
