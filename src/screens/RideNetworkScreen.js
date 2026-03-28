// DadApp — Ride Network Screen
// Browse available rides and manage your rides (driving + riding)
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { useAuth } from '../contexts/AuthContext';
import { searchRides, getMyRides } from '../services/rides';

const EVENT_TYPES = [
  { name: 'All', icon: 'apps-outline', color: COLORS.primary },
  { name: 'Practice', icon: 'fitness-outline', color: '#10B981' },
  { name: 'Game', icon: 'trophy-outline', color: '#F59E0B' },
  { name: 'Mentor Session', icon: 'people-outline', color: '#6366F1' },
  { name: 'Program', icon: 'calendar-outline', color: '#3B82F6' },
  { name: 'Other', icon: 'ellipsis-horizontal-outline', color: '#8B5CF6' },
];

const STATUS_CONFIG = {
  open: { label: 'Open', color: COLORS.success },
  full: { label: 'Full', color: COLORS.warning },
  in_progress: { label: 'In Progress', color: COLORS.primary },
  completed: { label: 'Completed', color: COLORS.textMuted },
  cancelled: { label: 'Cancelled', color: COLORS.error },
  pending: { label: 'Pending', color: COLORS.warning },
  approved: { label: 'Approved', color: COLORS.success },
};

function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || { label: status, color: COLORS.textMuted };
  return (
    <View style={[styles.statusBadge, { backgroundColor: config.color + '20' }]}>
      <Text style={[styles.statusBadgeText, { color: config.color }]}>
        {config.label}
      </Text>
    </View>
  );
}

function RideCard({ ride, onPress, showRequestStatus }) {
  const departureDate = new Date(ride.departure_time);
  const dateStr = departureDate.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const timeStr = departureDate.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  const eventConfig = EVENT_TYPES.find((e) => e.name === ride.event_type) || EVENT_TYPES[5];

  return (
    <TouchableOpacity style={styles.rideCard} onPress={onPress} activeOpacity={0.7}>
      {/* Left accent */}
      <View style={[styles.rideAccent, { backgroundColor: eventConfig.color }]} />

      <View style={styles.rideCardBody}>
        {/* Top row: event type + status */}
        <View style={styles.rideTopRow}>
          <View style={[styles.eventTag, { backgroundColor: eventConfig.color + '20' }]}>
            <Ionicons name={eventConfig.icon} size={12} color={eventConfig.color} />
            <Text style={[styles.eventTagText, { color: eventConfig.color }]}>
              {ride.event_type}
            </Text>
          </View>
          <StatusBadge status={showRequestStatus ? ride.request_status : ride.status} />
        </View>

        {/* Driver info */}
        <View style={styles.driverRow}>
          <View style={styles.driverAvatar}>
            <Ionicons name="person" size={14} color={COLORS.textMuted} />
          </View>
          <Text style={styles.driverName} numberOfLines={1}>
            {ride.driver?.name || 'Unknown Driver'}
          </Text>
          {ride.driver?.background_checked && (
            <Ionicons name="shield-checkmark" size={14} color={COLORS.success} />
          )}
        </View>

        {/* Pickup → Dropoff */}
        <View style={styles.routeRow}>
          <View style={styles.routeDots}>
            <View style={[styles.dot, { backgroundColor: COLORS.success }]} />
            <View style={styles.dotLine} />
            <View style={[styles.dot, { backgroundColor: COLORS.error }]} />
          </View>
          <View style={styles.routeLabels}>
            <Text style={styles.routeText} numberOfLines={1}>
              {ride.pickup_city || ride.pickup_address || 'Pickup TBD'}
            </Text>
            <Text style={styles.routeText} numberOfLines={1}>
              {ride.dropoff_city || ride.dropoff_address || 'Dropoff TBD'}
            </Text>
          </View>
        </View>

        {/* Bottom row: date/time + seats */}
        <View style={styles.rideBottomRow}>
          <View style={styles.rideDetail}>
            <Ionicons name="calendar-outline" size={13} color={COLORS.textMuted} />
            <Text style={styles.rideDetailText}>{dateStr}</Text>
          </View>
          <View style={styles.rideDetail}>
            <Ionicons name="time-outline" size={13} color={COLORS.textMuted} />
            <Text style={styles.rideDetailText}>{timeStr}</Text>
          </View>
          <View style={styles.rideDetail}>
            <Ionicons name="people-outline" size={13} color={COLORS.textMuted} />
            <Text style={styles.rideDetailText}>
              {ride.seats_available} seat{ride.seats_available !== 1 ? 's' : ''}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function RideNetworkScreen({ navigation }) {
  const { user, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('find');
  const [searchCity, setSearchCity] = useState('');
  const [selectedEvent, setSelectedEvent] = useState('All');
  const [rides, setRides] = useState([]);
  const [myDriving, setMyDriving] = useState([]);
  const [myRiding, setMyRiding] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Load find-a-ride results
  const loadRides = useCallback(async () => {
    try {
      const results = await searchRides({
        city: searchCity.trim() || null,
        eventType: selectedEvent === 'All' ? null : selectedEvent,
      });
      setRides(results);
    } catch (err) {
      console.warn('Failed to load rides:', err);
      setRides([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [searchCity, selectedEvent]);

  // Load my rides
  const loadMyRides = useCallback(async () => {
    if (!isAuthenticated || !user?.id) {
      setMyDriving([]);
      setMyRiding([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      const { driving, riding } = await getMyRides(user.id);
      setMyDriving(driving);
      setMyRiding(riding);
    } catch (err) {
      console.warn('Failed to load my rides:', err);
      setMyDriving([]);
      setMyRiding([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id, isAuthenticated]);

  useEffect(() => {
    setLoading(true);
    if (activeTab === 'find') {
      const debounce = setTimeout(loadRides, 300);
      return () => clearTimeout(debounce);
    } else {
      loadMyRides();
    }
  }, [activeTab, loadRides, loadMyRides]);

  const onRefresh = () => {
    setRefreshing(true);
    if (activeTab === 'find') loadRides();
    else loadMyRides();
  };

  const navigateToDetail = (rideId) => {
    navigation.navigate('RideDetail', { rideId });
  };

  const renderFindContent = () => (
    <>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={searchCity}
            onChangeText={setSearchCity}
            placeholder="Search by city..."
            placeholderTextColor={COLORS.textMuted}
          />
          {searchCity.length > 0 && (
            <TouchableOpacity onPress={() => setSearchCity('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Event Type Chips */}
      <FlatList
        horizontal
        data={EVENT_TYPES}
        keyExtractor={(item) => item.name}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipList}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.chip,
              selectedEvent === item.name && { backgroundColor: item.color + '20', borderColor: item.color },
            ]}
            onPress={() => setSelectedEvent(item.name)}
          >
            <Ionicons
              name={item.icon}
              size={16}
              color={selectedEvent === item.name ? item.color : COLORS.textMuted}
            />
            <Text
              style={[
                styles.chipText,
                selectedEvent === item.name && { color: item.color },
              ]}
            >
              {item.name}
            </Text>
          </TouchableOpacity>
        )}
      />
    </>
  );

  const renderRideItem = ({ item }) => (
    <RideCard
      ride={item}
      onPress={() => navigateToDetail(item.id)}
      showRequestStatus={false}
    />
  );

  const renderMyRideItem = ({ item }) => (
    <RideCard
      ride={item}
      onPress={() => navigateToDetail(item.id)}
      showRequestStatus={!!item.request_status}
    />
  );

  // Combine my driving + riding lists for My Rides tab
  const myRidesData = [
    ...myDriving.map((r) => ({ ...r, _section: 'driving' })),
    ...myRiding.map((r) => ({ ...r, _section: 'riding' })),
  ];

  return (
    <SafeAreaView style={styles.container}>
      {/* Tab Bar */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'find' && styles.tabActive]}
          onPress={() => setActiveTab('find')}
        >
          <Ionicons
            name="car-outline"
            size={18}
            color={activeTab === 'find' ? COLORS.primary : COLORS.textMuted}
          />
          <Text style={[styles.tabText, activeTab === 'find' && styles.tabTextActive]}>
            Find a Ride
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'my' && styles.tabActive]}
          onPress={() => setActiveTab('my')}
        >
          <Ionicons
            name="list-outline"
            size={18}
            color={activeTab === 'my' ? COLORS.primary : COLORS.textMuted}
          />
          <Text style={[styles.tabText, activeTab === 'my' && styles.tabTextActive]}>
            My Rides
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'find' && renderFindContent()}

      {/* Ride List */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : activeTab === 'find' ? (
        <FlatList
          data={rides}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
          }
          renderItem={renderRideItem}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="car-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No rides found</Text>
              <Text style={styles.emptyDesc}>
                No rides match your filters. Try a different city or event type.
              </Text>
            </View>
          }
        />
      ) : (
        <FlatList
          data={myRidesData}
          keyExtractor={(item, index) => `${item._section}-${item.id}-${index}`}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
          }
          renderItem={({ item }) => {
            // Section headers
            const isFirstDriving = item._section === 'driving' && myRidesData.indexOf(item) === 0;
            const isFirstRiding =
              item._section === 'riding' &&
              myRidesData.findIndex((r) => r._section === 'riding') === myRidesData.indexOf(item);

            return (
              <View>
                {isFirstDriving && myDriving.length > 0 && (
                  <Text style={styles.sectionHeader}>Driving</Text>
                )}
                {isFirstRiding && myRiding.length > 0 && (
                  <Text style={styles.sectionHeader}>Riding In</Text>
                )}
                <RideCard
                  ride={item}
                  onPress={() => navigateToDetail(item.id)}
                  showRequestStatus={item._section === 'riding'}
                />
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="car-sport-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No rides yet</Text>
              <Text style={styles.emptyDesc}>
                {isAuthenticated
                  ? 'Offer a ride or find one to join!'
                  : 'Sign in to start sharing rides.'}
              </Text>
            </View>
          }
        />
      )}

      {/* FAB — Offer a Ride */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('OfferRide')}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  // Tab bar
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    gap: SPACING.xs,
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium,
    color: COLORS.textMuted,
  },
  tabTextActive: {
    color: COLORS.primary,
    fontWeight: FONTS.weights.semibold,
  },
  // Search
  searchContainer: {
    padding: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
  },
  // Chips
  chipList: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.xs + 2,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  chipText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
    fontWeight: FONTS.weights.medium,
  },
  // List
  listContent: {
    padding: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: 100,
  },
  sectionHeader: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  // Ride card
  rideCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginBottom: SPACING.sm,
  },
  rideAccent: {
    width: 4,
  },
  rideCardBody: {
    flex: 1,
    padding: SPACING.md,
  },
  rideTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  eventTag: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    paddingVertical: 3,
    paddingHorizontal: SPACING.sm + 2,
    gap: 4,
  },
  eventTagText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.semibold,
  },
  statusBadge: {
    borderRadius: RADIUS.full,
    paddingVertical: 2,
    paddingHorizontal: SPACING.sm,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: FONTS.weights.semibold,
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  driverAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverName: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  // Route visualization
  routeRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  routeDots: {
    alignItems: 'center',
    width: 12,
    paddingVertical: 2,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotLine: {
    width: 2,
    flex: 1,
    backgroundColor: COLORS.border,
    marginVertical: 2,
  },
  routeLabels: {
    flex: 1,
    justifyContent: 'space-between',
  },
  routeText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
  },
  // Bottom details
  rideBottomRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  rideDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  rideDetailText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
  },
  // States
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxl,
  },
  emptyTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  emptyDesc: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
  // FAB
  fab: {
    position: 'absolute',
    bottom: SPACING.lg,
    right: SPACING.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
});
