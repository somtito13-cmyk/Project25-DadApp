// DadApp — Gear Exchange Screen
// Browse the free gear marketplace with search and filters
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
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { searchGear } from '../services/gear';

const { width } = Dimensions.get('window');
const CARD_GAP = SPACING.sm;
const CARD_WIDTH = (width - SPACING.md * 2 - CARD_GAP) / 2;

const CATEGORIES = [
  { name: 'All', icon: 'apps-outline', color: COLORS.primary },
  { name: 'Sports', icon: 'football-outline', color: '#EF4444' },
  { name: 'Outdoor', icon: 'leaf-outline', color: '#10B981' },
  { name: 'Tools', icon: 'construct-outline', color: '#F59E0B' },
  { name: 'Clothing', icon: 'shirt-outline', color: '#6366F1' },
  { name: 'School', icon: 'school-outline', color: '#3B82F6' },
  { name: 'Other', icon: 'ellipsis-horizontal-outline', color: '#8B5CF6' },
];

const CONDITIONS = [
  { label: 'Any', value: null },
  { label: 'New', value: 'new' },
  { label: 'Good', value: 'good' },
  { label: 'Fair', value: 'fair' },
];

const CATEGORY_ICONS = {
  Sports: { icon: 'football-outline', color: '#EF4444' },
  Outdoor: { icon: 'leaf-outline', color: '#10B981' },
  Tools: { icon: 'construct-outline', color: '#F59E0B' },
  Clothing: { icon: 'shirt-outline', color: '#6366F1' },
  School: { icon: 'school-outline', color: '#3B82F6' },
  Other: { icon: 'ellipsis-horizontal-outline', color: '#8B5CF6' },
};

function ConditionBadge({ condition }) {
  const colors = {
    new: '#10B981',
    good: '#3B82F6',
    fair: '#F59E0B',
  };
  const c = colors[condition] || COLORS.textMuted;
  return (
    <View style={[styles.conditionBadge, { backgroundColor: c + '20' }]}>
      <Text style={[styles.conditionBadgeText, { color: c }]}>
        {condition ? condition.charAt(0).toUpperCase() + condition.slice(1) : 'Used'}
      </Text>
    </View>
  );
}

function GearCard({ item, onPress }) {
  const catInfo = CATEGORY_ICONS[item.category] || { icon: 'cube-outline', color: COLORS.textMuted };

  return (
    <TouchableOpacity style={styles.gearCard} onPress={onPress} activeOpacity={0.7}>
      {/* Image placeholder with category icon */}
      <View style={[styles.imagePlaceholder, { backgroundColor: catInfo.color + '15' }]}>
        <Ionicons name={catInfo.icon} size={40} color={catInfo.color} />
        {/* Free badge */}
        <View style={styles.freeBadge}>
          <Text style={styles.freeBadgeText}>FREE</Text>
        </View>
      </View>

      <View style={styles.gearCardBody}>
        <Text style={styles.gearTitle} numberOfLines={1}>{item.title}</Text>
        <View style={styles.gearMeta}>
          <ConditionBadge condition={item.condition} />
        </View>
        {item.city && (
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={12} color={COLORS.textMuted} />
            <Text style={styles.locationText} numberOfLines={1}>{item.city}</Text>
          </View>
        )}
        {item.donor && (
          <View style={styles.donorRow}>
            <Ionicons name="person-outline" size={12} color={COLORS.textMuted} />
            <Text style={styles.donorText} numberOfLines={1}>{item.donor.name || 'Anonymous'}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

export default function GearExchangeScreen({ navigation }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCondition, setSelectedCondition] = useState(null);

  const loadListings = useCallback(async () => {
    try {
      const results = await searchGear({
        category: selectedCategory === 'All' ? null : selectedCategory,
        condition: selectedCondition,
        searchText: searchText.trim() || null,
      });
      setListings(results);
    } catch (err) {
      console.warn('Failed to load gear:', err);
      setListings([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedCategory, selectedCondition, searchText]);

  useEffect(() => {
    setLoading(true);
    const debounce = setTimeout(loadListings, 300);
    return () => clearTimeout(debounce);
  }, [loadListings]);

  const onRefresh = () => {
    setRefreshing(true);
    loadListings();
  };

  const renderGearCard = ({ item }) => (
    <GearCard
      item={item}
      onPress={() => navigation.navigate('GearDetail', { listingId: item.id })}
    />
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Search gear, equipment, supplies..."
            placeholderTextColor={COLORS.textMuted}
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Category Chips */}
      <FlatList
        horizontal
        data={CATEGORIES}
        keyExtractor={(item) => item.name}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipList}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.chip,
              selectedCategory === item.name && { backgroundColor: item.color + '20', borderColor: item.color },
            ]}
            onPress={() => setSelectedCategory(item.name)}
          >
            <Ionicons
              name={item.icon}
              size={16}
              color={selectedCategory === item.name ? item.color : COLORS.textMuted}
            />
            <Text
              style={[
                styles.chipText,
                selectedCategory === item.name && { color: item.color },
              ]}
            >
              {item.name}
            </Text>
          </TouchableOpacity>
        )}
      />

      {/* Condition Filter */}
      <FlatList
        horizontal
        data={CONDITIONS}
        keyExtractor={(item) => item.label}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.conditionChipList}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.conditionChip,
              selectedCondition === item.value && styles.conditionChipActive,
            ]}
            onPress={() => setSelectedCondition(item.value)}
          >
            <Text
              style={[
                styles.conditionChipText,
                selectedCondition === item.value && styles.conditionChipTextActive,
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        )}
      />

      {/* Results Grid */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={listings}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.gridList}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
          }
          renderItem={renderGearCard}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="gift-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No gear found</Text>
              <Text style={styles.emptyDesc}>
                Be the first to share some gear with fellow dads!
              </Text>
            </View>
          }
        />
      )}

      {/* FAB — Post New Gear */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('PostGear')}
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
  conditionChipList: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  conditionChip: {
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  conditionChipActive: {
    backgroundColor: COLORS.primary + '20',
    borderColor: COLORS.primary,
  },
  conditionChipText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    fontWeight: FONTS.weights.medium,
  },
  conditionChipTextActive: {
    color: COLORS.primary,
  },
  gridList: {
    padding: SPACING.md,
    paddingTop: 0,
  },
  gridRow: {
    justifyContent: 'space-between',
    marginBottom: CARD_GAP,
  },
  gearCard: {
    width: CARD_WIDTH,
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  imagePlaceholder: {
    width: '100%',
    height: CARD_WIDTH * 0.75,
    alignItems: 'center',
    justifyContent: 'center',
  },
  freeBadge: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
    backgroundColor: '#10B981',
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
  },
  freeBadgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.bold,
    color: '#FFFFFF',
  },
  gearCardBody: {
    padding: SPACING.sm,
  },
  gearTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  gearMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  conditionBadge: {
    borderRadius: RADIUS.full,
    paddingVertical: 1,
    paddingHorizontal: SPACING.sm,
  },
  conditionBadgeText: {
    fontSize: 10,
    fontWeight: FONTS.weights.semibold,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginBottom: 2,
  },
  locationText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
  },
  donorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  donorText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
  },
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
