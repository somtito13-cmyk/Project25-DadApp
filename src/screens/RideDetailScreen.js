// DadApp — Ride Detail Screen
// View ride info, request to join, manage requests, start/complete rides
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { useAuth } from '../contexts/AuthContext';
import {
  getRide,
  requestRide,
  getRideRequests,
  updateRideRequest,
  updateRideStatus,
  subscribeToRide,
} from '../services/rides';

const STATUS_CONFIG = {
  open: { label: 'Open', color: COLORS.success, icon: 'radio-button-on' },
  full: { label: 'Full', color: COLORS.warning, icon: 'people' },
  in_progress: { label: 'In Progress', color: COLORS.primary, icon: 'navigate' },
  completed: { label: 'Completed', color: COLORS.textMuted, icon: 'checkmark-circle' },
  cancelled: { label: 'Cancelled', color: COLORS.error, icon: 'close-circle' },
};

const EVENT_ICONS = {
  Practice: { icon: 'fitness-outline', color: '#10B981' },
  Game: { icon: 'trophy-outline', color: '#F59E0B' },
  'Mentor Session': { icon: 'people-outline', color: '#6366F1' },
  Program: { icon: 'calendar-outline', color: '#3B82F6' },
  Other: { icon: 'ellipsis-horizontal-outline', color: '#8B5CF6' },
};

function RequestCard({ request, onApprove, onReject }) {
  const statusColors = {
    pending: COLORS.warning,
    approved: COLORS.success,
    declined: COLORS.error,
  };
  const statusColor = statusColors[request.status] || COLORS.textMuted;

  return (
    <View style={styles.requestCard}>
      <View style={styles.requestHeader}>
        <View style={styles.requestAvatar}>
          <Ionicons name="person" size={18} color={COLORS.textMuted} />
        </View>
        <View style={styles.requestInfo}>
          <Text style={styles.requestName}>{request.rider?.name || 'Anonymous'}</Text>
          <View style={[styles.requestStatusBadge, { backgroundColor: statusColor + '20' }]}>
            <Text style={[styles.requestStatusText, { color: statusColor }]}>
              {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
            </Text>
          </View>
        </View>
      </View>
      {request.message && (
        <Text style={styles.requestMessage}>{request.message}</Text>
      )}
      {request.status === 'pending' && (
        <View style={styles.requestActions}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.approveBtn]}
            onPress={() => onApprove(request.id)}
          >
            <Ionicons name="checkmark" size={16} color="#FFFFFF" />
            <Text style={styles.actionBtnText}>Approve</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.rejectBtn]}
            onPress={() => onReject(request.id)}
          >
            <Ionicons name="close" size={16} color="#FFFFFF" />
            <Text style={styles.actionBtnText}>Decline</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

export default function RideDetailScreen({ route, navigation }) {
  const { rideId } = route.params;
  const { user, isAuthenticated } = useAuth();

  const [ride, setRide] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requestModalVisible, setRequestModalVisible] = useState(false);
  const [requestMessage, setRequestMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isDriver = isAuthenticated && ride?.driver_id === user?.id;
  const isRider = ride?.riders?.some((r) => r.rider_id === user?.id || r.rider?.id === user?.id);

  const loadRide = useCallback(async () => {
    try {
      const data = await getRide(rideId);
      setRide(data);

      // If current user is the driver, load requests
      if (user?.id && data.driver_id === user.id) {
        const reqData = await getRideRequests(rideId, user.id);
        setRequests(reqData);
      }
    } catch (err) {
      console.warn('Failed to load ride:', err);
      Alert.alert('Error', 'Could not load this ride.');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  }, [rideId, user?.id]);

  useEffect(() => {
    loadRide();
  }, [loadRide]);

  // Real-time subscription
  useEffect(() => {
    const channel = subscribeToRide(rideId, (payload) => {
      // Refresh data on any change
      loadRide();
    });

    return () => {
      channel.unsubscribe();
    };
  }, [rideId, loadRide]);

  const handleRequestRide = async () => {
    if (!isAuthenticated) return;
    setSubmitting(true);
    try {
      await requestRide(rideId, user.id, null, requestMessage.trim());
      setRequestModalVisible(false);
      setRequestMessage('');
      Alert.alert('Request Sent!', 'The driver will review your request.');
      loadRide();
    } catch (err) {
      console.warn('Request failed:', err);
      Alert.alert('Error', 'Could not submit your request. You may have already requested this ride.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (requestId) => {
    try {
      await updateRideRequest(requestId, user.id, 'approved');
      Alert.alert('Approved!', 'The rider has been approved for this ride.');
      loadRide();
    } catch (err) {
      console.warn('Approve failed:', err);
      Alert.alert('Error', 'Could not approve the request.');
    }
  };

  const handleReject = async (requestId) => {
    Alert.alert('Decline Request', 'Are you sure you want to decline this rider?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Decline',
        style: 'destructive',
        onPress: async () => {
          try {
            await updateRideRequest(requestId, user.id, 'declined');
            loadRide();
          } catch (err) {
            console.warn('Decline failed:', err);
            Alert.alert('Error', 'Could not decline the request.');
          }
        },
      },
    ]);
  };

  const handleStartRide = () => {
    Alert.alert('Start Ride', 'Start this ride? Guardians will be notified.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Start',
        onPress: async () => {
          try {
            await updateRideStatus(rideId, user.id, 'in_progress');
            loadRide();
          } catch (err) {
            console.warn('Start ride failed:', err);
            Alert.alert('Error', 'Could not start the ride.');
          }
        },
      },
    ]);
  };

  const handleCompleteRide = () => {
    Alert.alert('Complete Ride', 'Mark this ride as completed?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Complete',
        onPress: async () => {
          try {
            await updateRideStatus(rideId, user.id, 'completed');
            loadRide();
          } catch (err) {
            console.warn('Complete ride failed:', err);
            Alert.alert('Error', 'Could not complete the ride.');
          }
        },
      },
    ]);
  };

  const handleCancelRide = () => {
    Alert.alert('Cancel Ride', 'Are you sure you want to cancel this ride?', [
      { text: 'Keep Ride', style: 'cancel' },
      {
        text: 'Cancel Ride',
        style: 'destructive',
        onPress: async () => {
          try {
            await updateRideStatus(rideId, user.id, 'cancelled');
            loadRide();
          } catch (err) {
            console.warn('Cancel ride failed:', err);
            Alert.alert('Error', 'Could not cancel the ride.');
          }
        },
      },
    ]);
  };

  const openMap = (address) => {
    if (address) {
      const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
      Linking.openURL(url);
    }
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
  const eventConfig = EVENT_ICONS[ride.event_type] || EVENT_ICONS.Other;
  const departureDate = new Date(ride.departure_time);
  const dateStr = departureDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const timeStr = departureDate.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  const memberSince = ride.driver?.created_at
    ? new Date(ride.driver.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : null;
  const pendingRequests = requests.filter((r) => r.status === 'pending');

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Back button */}
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>

        {/* Active ride banner */}
        {ride.status === 'in_progress' && (
          <View style={styles.activeBanner}>
            <Ionicons name="navigate" size={20} color="#FFFFFF" />
            <Text style={styles.activeBannerText}>Ride is Active</Text>
            <TouchableOpacity
              style={styles.trackBtn}
              onPress={() => navigation.navigate('RideTracking', { rideId: ride.id })}
            >
              <Text style={styles.trackBtnText}>Track</Text>
              <Ionicons name="chevron-forward" size={14} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
        )}

        {/* Status + Event type header */}
        <View style={styles.headerSection}>
          <View style={styles.headerTopRow}>
            <View style={[styles.eventTag, { backgroundColor: eventConfig.color + '20' }]}>
              <Ionicons name={eventConfig.icon} size={16} color={eventConfig.color} />
              <Text style={[styles.eventTagText, { color: eventConfig.color }]}>
                {ride.event_type}
              </Text>
            </View>
            <View style={[styles.statusTag, { backgroundColor: statusConfig.color + '20' }]}>
              <Ionicons name={statusConfig.icon} size={14} color={statusConfig.color} />
              <Text style={[styles.statusTagText, { color: statusConfig.color }]}>
                {statusConfig.label}
              </Text>
            </View>
          </View>
        </View>

        {/* Driver Info Card */}
        <View style={styles.driverCard}>
          <View style={styles.driverAvatar}>
            <Ionicons name="person" size={24} color={COLORS.textMuted} />
          </View>
          <View style={styles.driverInfo}>
            <View style={styles.driverNameRow}>
              <Text style={styles.driverName}>{ride.driver?.name || 'Unknown Driver'}</Text>
              {ride.driver?.background_checked && (
                <View style={styles.verifiedBadge}>
                  <Ionicons name="shield-checkmark" size={14} color={COLORS.success} />
                  <Text style={styles.verifiedText}>Verified</Text>
                </View>
              )}
            </View>
            {memberSince && (
              <Text style={styles.driverSince}>Member since {memberSince}</Text>
            )}
          </View>
          {isDriver && (
            <View style={styles.youBadge}>
              <Text style={styles.youBadgeText}>You</Text>
            </View>
          )}
        </View>

        {/* Pickup Location */}
        <TouchableOpacity
          style={styles.locationCard}
          onPress={() => openMap(ride.pickup_address || ride.pickup_city)}
          activeOpacity={0.7}
        >
          <View style={[styles.locationDot, { backgroundColor: COLORS.success }]}>
            <Ionicons name="location" size={16} color="#FFFFFF" />
          </View>
          <View style={styles.locationInfo}>
            <Text style={styles.locationLabel}>Pickup</Text>
            <Text style={styles.locationText}>
              {ride.pickup_address || ride.pickup_city || 'TBD'}
            </Text>
          </View>
          <Ionicons name="open-outline" size={16} color={COLORS.textMuted} />
        </TouchableOpacity>

        {/* Dropoff Location */}
        <TouchableOpacity
          style={styles.locationCard}
          onPress={() => openMap(ride.dropoff_address || ride.dropoff_city)}
          activeOpacity={0.7}
        >
          <View style={[styles.locationDot, { backgroundColor: COLORS.error }]}>
            <Ionicons name="location" size={16} color="#FFFFFF" />
          </View>
          <View style={styles.locationInfo}>
            <Text style={styles.locationLabel}>Dropoff</Text>
            <Text style={styles.locationText}>
              {ride.dropoff_address || ride.dropoff_city || 'TBD'}
            </Text>
          </View>
          <Ionicons name="open-outline" size={16} color={COLORS.textMuted} />
        </TouchableOpacity>

        {/* Date, Time, Seats */}
        <View style={styles.detailsRow}>
          <View style={styles.detailCard}>
            <Ionicons name="calendar" size={20} color={COLORS.primary} />
            <Text style={styles.detailValue}>{dateStr}</Text>
          </View>
          <View style={styles.detailCard}>
            <Ionicons name="time" size={20} color={COLORS.primary} />
            <Text style={styles.detailValue}>{timeStr}</Text>
          </View>
          <View style={styles.detailCard}>
            <Ionicons name="people" size={20} color={COLORS.primary} />
            <Text style={styles.detailValue}>
              {ride.seats_available} seat{ride.seats_available !== 1 ? 's' : ''} available
            </Text>
          </View>
        </View>

        {/* Notes */}
        {ride.notes && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <Text style={styles.notesText}>{ride.notes}</Text>
          </View>
        )}

        {/* Approved Riders */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Riders ({ride.riders?.length || 0})
          </Text>
          {(!ride.riders || ride.riders.length === 0) ? (
            <Text style={styles.noItemsText}>No riders approved yet.</Text>
          ) : (
            ride.riders.map((riderEntry) => (
              <View key={riderEntry.id} style={styles.riderRow}>
                <View style={styles.riderAvatar}>
                  <Ionicons name="person" size={14} color={COLORS.textMuted} />
                </View>
                <Text style={styles.riderName}>
                  {riderEntry.rider?.name || 'Anonymous'}
                </Text>
                <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
              </View>
            ))
          )}
        </View>

        {/* Guardian info notice */}
        {!isDriver && isAuthenticated && (
          <View style={styles.guardianNotice}>
            <Ionicons name="information-circle" size={20} color={COLORS.primary} />
            <Text style={styles.guardianNoticeText}>
              Your guardian will be notified when this ride starts and ends.
            </Text>
          </View>
        )}

        {/* Driver: Pending Requests */}
        {isDriver && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Pending Requests ({pendingRequests.length})
            </Text>
            {requests.length === 0 ? (
              <Text style={styles.noItemsText}>No requests yet.</Text>
            ) : (
              requests.map((req) => (
                <RequestCard
                  key={req.id}
                  request={req}
                  onApprove={handleApprove}
                  onReject={handleReject}
                />
              ))
            )}
          </View>
        )}

        {/* Driver controls */}
        {isDriver && (
          <View style={styles.driverControls}>
            {ride.status === 'open' || ride.status === 'full' ? (
              <>
                <TouchableOpacity
                  style={[styles.controlBtn, { backgroundColor: COLORS.success }]}
                  onPress={handleStartRide}
                  activeOpacity={0.8}
                >
                  <Ionicons name="play" size={20} color="#FFFFFF" />
                  <Text style={styles.controlBtnText}>Start Ride</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.controlBtn, { backgroundColor: COLORS.error }]}
                  onPress={handleCancelRide}
                  activeOpacity={0.8}
                >
                  <Ionicons name="close-circle" size={20} color="#FFFFFF" />
                  <Text style={styles.controlBtnText}>Cancel Ride</Text>
                </TouchableOpacity>
              </>
            ) : ride.status === 'in_progress' ? (
              <TouchableOpacity
                style={[styles.controlBtn, { backgroundColor: COLORS.primary }]}
                onPress={handleCompleteRide}
                activeOpacity={0.8}
              >
                <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                <Text style={styles.controlBtnText}>Complete Ride</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}

        {/* Spacer for bottom button */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom CTA for non-drivers */}
      {!isDriver && (
        <View style={styles.bottomBar}>
          {isAuthenticated ? (
            ride.status === 'open' && !isRider ? (
              <TouchableOpacity
                style={styles.requestButton}
                onPress={() => setRequestModalVisible(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="hand-left" size={20} color="#FFFFFF" />
                <Text style={styles.requestButtonText}>Request This Ride</Text>
              </TouchableOpacity>
            ) : isRider ? (
              <View style={styles.joinedButton}>
                <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
                <Text style={styles.joinedButtonText}>You're on this ride</Text>
              </View>
            ) : ride.status === 'in_progress' ? (
              <TouchableOpacity
                style={[styles.requestButton, { backgroundColor: COLORS.primary }]}
                onPress={() => navigation.navigate('RideTracking', { rideId: ride.id })}
                activeOpacity={0.8}
              >
                <Ionicons name="navigate" size={20} color="#FFFFFF" />
                <Text style={styles.requestButtonText}>Track This Ride</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.joinedButton}>
                <Ionicons name="information-circle" size={20} color={COLORS.textMuted} />
                <Text style={styles.joinedButtonText}>
                  {ride.status === 'full' ? 'This ride is full' : 'This ride is no longer available'}
                </Text>
              </View>
            )
          ) : (
            <TouchableOpacity
              style={[styles.requestButton, { backgroundColor: COLORS.bgElevated }]}
              onPress={() => navigation.navigate('Auth')}
              activeOpacity={0.8}
            >
              <Ionicons name="log-in-outline" size={20} color={COLORS.text} />
              <Text style={[styles.requestButtonText, { color: COLORS.text }]}>
                Sign in to request rides
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Request Modal */}
      <Modal
        visible={requestModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setRequestModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Request This Ride</Text>
              <TouchableOpacity onPress={() => setRequestModalVisible(false)}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalDesc}>
              Send a message to the driver about your ride request.
            </Text>
            <TextInput
              style={styles.modalInput}
              value={requestMessage}
              onChangeText={setRequestMessage}
              placeholder="Hi! My kid has practice at..."
              placeholderTextColor={COLORS.textMuted}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            <TouchableOpacity
              style={[styles.modalSubmitBtn, submitting && { opacity: 0.6 }]}
              onPress={handleRequestRide}
              disabled={submitting}
              activeOpacity={0.8}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.modalSubmitText}>Send Request</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  scrollContent: {
    paddingBottom: SPACING.md,
  },
  backBtn: {
    position: 'absolute',
    top: SPACING.md,
    left: SPACING.md,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.bg + 'CC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Active ride banner
  activeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
    marginTop: 56,
  },
  activeBannerText: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: '#FFFFFF',
  },
  trackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    gap: 2,
  },
  trackBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.primary,
  },
  // Header
  headerSection: {
    padding: SPACING.md,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingTop: 48,
  },
  eventTag: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    gap: 4,
  },
  eventTagText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
  },
  statusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    gap: 4,
  },
  statusTagText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
  },
  // Driver card
  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
  },
  driverAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverInfo: {
    flex: 1,
  },
  driverNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  driverName: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.success + '20',
    borderRadius: RADIUS.full,
    paddingVertical: 2,
    paddingHorizontal: SPACING.sm,
    gap: 3,
  },
  verifiedText: {
    fontSize: 10,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.success,
  },
  driverSince: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  youBadge: {
    backgroundColor: COLORS.primary + '20',
    borderRadius: RADIUS.full,
    paddingVertical: 2,
    paddingHorizontal: SPACING.sm,
  },
  youBadgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.primary,
  },
  // Location cards
  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
  },
  locationDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationInfo: {
    flex: 1,
  },
  locationLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    fontWeight: FONTS.weights.medium,
    marginBottom: 2,
  },
  locationText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text,
    fontWeight: FONTS.weights.medium,
  },
  // Details
  detailsRow: {
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  detailCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
  },
  detailValue: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text,
    fontWeight: FONTS.weights.medium,
  },
  // Sections
  section: {
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  notesText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  noItemsText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  // Riders list
  riderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.sm + 2,
    marginBottom: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
  },
  riderAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  riderName: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text,
  },
  // Guardian notice
  guardianNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '15',
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  guardianNoticeText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    lineHeight: 20,
  },
  // Requests
  requestCard: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  requestHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  requestAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  requestInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  requestName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  requestStatusBadge: {
    borderRadius: RADIUS.full,
    paddingVertical: 2,
    paddingHorizontal: SPACING.sm,
  },
  requestStatusText: {
    fontSize: 10,
    fontWeight: FONTS.weights.semibold,
  },
  requestMessage: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
    lineHeight: 20,
  },
  requestActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.sm,
    gap: 4,
  },
  approveBtn: {
    backgroundColor: COLORS.success,
  },
  rejectBtn: {
    backgroundColor: COLORS.error,
  },
  actionBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: '#FFFFFF',
  },
  // Driver controls
  driverControls: {
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
  },
  controlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  controlBtnText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: '#FFFFFF',
  },
  // Bottom bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: SPACING.md,
    paddingBottom: SPACING.lg,
    backgroundColor: COLORS.bg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  requestButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  requestButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: '#FFFFFF',
  },
  joinedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  joinedButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.medium,
    color: COLORS.textMuted,
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.bgCard,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  modalTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
  },
  modalDesc: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  modalInput: {
    backgroundColor: COLORS.bgInput,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
    minHeight: 100,
    marginBottom: SPACING.md,
  },
  modalSubmitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSubmitText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: '#FFFFFF',
  },
});
