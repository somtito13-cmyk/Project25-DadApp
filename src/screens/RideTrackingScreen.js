// DadApp — Ride Tracking Screen
// Live ride tracking view with timeline and real-time updates
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { useAuth } from '../contexts/AuthContext';
import { getRide, getTrackingPoints, subscribeToRide } from '../services/rides';

const STATUS_CONFIG = {
  open: { label: 'Open', color: COLORS.success },
  full: { label: 'Full', color: COLORS.warning },
  in_progress: { label: 'In Progress', color: COLORS.primary },
  completed: { label: 'Completed', color: COLORS.textMuted },
  cancelled: { label: 'Cancelled', color: COLORS.error },
};

function TimelineEvent({ icon, iconColor, title, timestamp, isLast }) {
  return (
    <View style={styles.timelineItem}>
      <View style={styles.timelineDotCol}>
        <View style={[styles.timelineDot, { backgroundColor: iconColor + '20' }]}>
          <Ionicons name={icon} size={16} color={iconColor} />
        </View>
        {!isLast && <View style={styles.timelineLine} />}
      </View>
      <View style={styles.timelineContent}>
        <Text style={styles.timelineTitle}>{title}</Text>
        {timestamp && (
          <Text style={styles.timelineTime}>
            {new Date(timestamp).toLocaleTimeString('en-US', {
              hour: 'numeric',
              minute: '2-digit',
            })}
            {' - '}
            {new Date(timestamp).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
            })}
          </Text>
        )}
      </View>
    </View>
  );
}

export default function RideTrackingScreen({ route, navigation }) {
  const { rideId } = route.params;
  const { user, profile } = useAuth();

  const [ride, setRide] = useState(null);
  const [trackingPoints, setTrackingPoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const isGuardian = profile?.role === 'guardian';

  const loadData = useCallback(async () => {
    try {
      const [rideData, points] = await Promise.all([
        getRide(rideId),
        getTrackingPoints(rideId),
      ]);
      setRide(rideData);
      setTrackingPoints(points);
    } catch (err) {
      console.warn('Failed to load tracking data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [rideId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time subscription
  useEffect(() => {
    const channel = subscribeToRide(rideId, (payload) => {
      loadData();
    });

    return () => {
      channel.unsubscribe();
    };
  }, [rideId, loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!ride) return null;

  const statusConfig = STATUS_CONFIG[ride.status] || STATUS_CONFIG.open;
  const lastPoint = trackingPoints.length > 0 ? trackingPoints[trackingPoints.length - 1] : null;

  // Build timeline events
  const timelineEvents = [];

  if (ride.departure_time) {
    timelineEvents.push({
      icon: 'calendar-outline',
      iconColor: COLORS.textSecondary,
      title: 'Ride scheduled',
      timestamp: ride.departure_time,
    });
  }

  if (ride.started_at) {
    timelineEvents.push({
      icon: 'play-circle',
      iconColor: COLORS.success,
      title: 'Ride started',
      timestamp: ride.started_at,
    });
  }

  // Add last few tracking points to timeline
  const recentPoints = trackingPoints.slice(-5);
  recentPoints.forEach((pt) => {
    timelineEvents.push({
      icon: 'navigate',
      iconColor: COLORS.primary,
      title: `Location updated (${pt.lat.toFixed(4)}, ${pt.lng.toFixed(4)})`,
      timestamp: pt.recorded_at,
    });
  });

  if (ride.completed_at) {
    timelineEvents.push({
      icon: 'checkmark-circle',
      iconColor: COLORS.success,
      title: 'Ride completed',
      timestamp: ride.completed_at,
    });
  }

  if (ride.status === 'cancelled') {
    timelineEvents.push({
      icon: 'close-circle',
      iconColor: COLORS.error,
      title: 'Ride cancelled',
      timestamp: null,
    });
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ride Tracking</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
      >
        {/* Guardian banner */}
        {isGuardian && (
          <View style={styles.guardianBanner}>
            <Ionicons name="shield-checkmark" size={22} color="#FFFFFF" />
            <Text style={styles.guardianBannerText}>Your child is on this ride</Text>
          </View>
        )}

        {/* Status card */}
        <View style={styles.statusCard}>
          <View style={[styles.statusDot, { backgroundColor: statusConfig.color }]} />
          <View style={styles.statusInfo}>
            <Text style={styles.statusLabel}>Ride Status</Text>
            <Text style={[styles.statusValue, { color: statusConfig.color }]}>
              {statusConfig.label}
            </Text>
          </View>
          {ride.status === 'in_progress' && (
            <View style={styles.liveIndicator}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE</Text>
            </View>
          )}
        </View>

        {/* Driver info */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Ionicons name="person" size={18} color={COLORS.textMuted} />
            <Text style={styles.infoLabel}>Driver</Text>
            <Text style={styles.infoValue}>{ride.driver?.name || 'Unknown'}</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoRow}>
            <Ionicons name="location" size={18} color={COLORS.success} />
            <Text style={styles.infoLabel}>Pickup</Text>
            <Text style={styles.infoValue} numberOfLines={1}>
              {ride.pickup_city || ride.pickup_address || 'TBD'}
            </Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoRow}>
            <Ionicons name="flag" size={18} color={COLORS.error} />
            <Text style={styles.infoLabel}>Dropoff</Text>
            <Text style={styles.infoValue} numberOfLines={1}>
              {ride.dropoff_city || ride.dropoff_address || 'TBD'}
            </Text>
          </View>
        </View>

        {/* Map placeholder */}
        <View style={styles.mapPlaceholder}>
          <View style={styles.mapIconCircle}>
            <Ionicons name="map" size={40} color={COLORS.primary} />
          </View>
          <Text style={styles.mapPlaceholderTitle}>Map view coming soon</Text>
          <Text style={styles.mapPlaceholderDesc}>
            Live GPS tracking will appear here in a future update.
          </Text>
        </View>

        {/* Last known location */}
        {lastPoint && (
          <View style={styles.lastLocationCard}>
            <Ionicons name="navigate" size={20} color={COLORS.primary} />
            <View style={styles.lastLocationInfo}>
              <Text style={styles.lastLocationLabel}>Last known location</Text>
              <Text style={styles.lastLocationValue}>
                ({lastPoint.lat.toFixed(4)}, {lastPoint.lng.toFixed(4)}) at{' '}
                {new Date(lastPoint.recorded_at).toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </Text>
            </View>
          </View>
        )}

        {/* Ride Timeline */}
        <View style={styles.timelineSection}>
          <Text style={styles.sectionTitle}>Ride Timeline</Text>
          {timelineEvents.length === 0 ? (
            <Text style={styles.noEventsText}>
              No activity yet. Timeline will update when the ride starts.
            </Text>
          ) : (
            timelineEvents.map((event, index) => (
              <TimelineEvent
                key={index}
                icon={event.icon}
                iconColor={event.iconColor}
                title={event.title}
                timestamp={event.timestamp}
                isLast={index === timelineEvents.length - 1}
              />
            ))
          )}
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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
  },
  scrollContent: {
    padding: SPACING.md,
  },
  // Guardian banner
  guardianBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.amber,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  guardianBannerText: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: '#FFFFFF',
  },
  // Status card
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  statusInfo: {
    flex: 1,
  },
  statusLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
  },
  statusValue: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.error + '20',
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm + 2,
    gap: SPACING.xs,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.error,
  },
  liveText: {
    fontSize: 10,
    fontWeight: FONTS.weights.bold,
    color: COLORS.error,
    letterSpacing: 1,
  },
  // Info card
  infoCard: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.sm,
  },
  infoLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
    width: 60,
  },
  infoValue: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text,
  },
  infoDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  // Map placeholder
  mapPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary + '10',
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primary + '30',
    borderStyle: 'dashed',
  },
  mapIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  mapPlaceholderTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  mapPlaceholderDesc: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  // Last location
  lastLocationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
  },
  lastLocationInfo: {
    flex: 1,
  },
  lastLocationLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
  },
  lastLocationValue: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text,
    marginTop: 2,
  },
  // Timeline
  timelineSection: {
    marginTop: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  noEventsText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  timelineItem: {
    flexDirection: 'row',
    minHeight: 56,
  },
  timelineDotCol: {
    alignItems: 'center',
    width: 40,
  },
  timelineDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: COLORS.border,
    marginVertical: 4,
  },
  timelineContent: {
    flex: 1,
    paddingLeft: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  timelineTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text,
  },
  timelineTime: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});
