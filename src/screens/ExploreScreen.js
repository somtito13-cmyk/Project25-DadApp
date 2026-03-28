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
import { searchPrograms } from '../services/programs';

const CATEGORIES = [
  { name: 'All', icon: 'apps-outline', color: COLORS.primary },
  { name: 'Sports', icon: 'football-outline', color: '#EF4444' },
  { name: 'Outdoor', icon: 'leaf-outline', color: '#10B981' },
  { name: 'Trades', icon: 'construct-outline', color: '#F59E0B' },
  { name: 'Mentorship', icon: 'people-outline', color: '#6366F1' },
  { name: 'Academic', icon: 'school-outline', color: '#3B82F6' },
  { name: 'Arts', icon: 'color-palette-outline', color: '#EC4899' },
  { name: 'Life Skills', icon: 'bulb-outline', color: '#8B5CF6' },
];

const COST_FILTERS = [
  { label: 'Any Price', value: null },
  { label: 'Free', value: 'free' },
  { label: 'Low Cost', value: 'low' },
  { label: 'Aid Available', value: 'aid' },
];

function CostBadge({ cost, financialAid }) {
  if (cost === 'free') {
    return (
      <View style={[styles.costBadge, { backgroundColor: '#10B981' + '20' }]}>
        <Text style={[styles.costBadgeText, { color: '#10B981' }]}>Free</Text>
      </View>
    );
  }
  if (financialAid) {
    return (
      <View style={[styles.costBadge, { backgroundColor: '#6366F1' + '20' }]}>
        <Text style={[styles.costBadgeText, { color: '#6366F1' }]}>Aid Available</Text>
      </View>
    );
  }
  if (cost === 'low') {
    return (
      <View style={[styles.costBadge, { backgroundColor: '#F59E0B' + '20' }]}>
        <Text style={[styles.costBadgeText, { color: '#F59E0B' }]}>Low Cost</Text>
      </View>
    );
  }
  return null;
}

function ProgramCard({ program, onPress }) {
  const cat = CATEGORIES.find((c) => c.name === program.category) || CATEGORIES[0];

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.cardHeader}>
        <View style={[styles.catIcon, { backgroundColor: cat.color + '20' }]}>
          <Ionicons name={cat.icon} size={22} color={cat.color} />
        </View>
        <View style={styles.cardHeaderText}>
          <Text style={styles.cardTitle} numberOfLines={1}>{program.name}</Text>
          <Text style={styles.cardCategory}>{program.category}</Text>
        </View>
        <CostBadge cost={program.cost} financialAid={program.financial_aid} />
      </View>
      <Text style={styles.cardDesc} numberOfLines={2}>{program.description}</Text>
      <View style={styles.cardMeta}>
        {program.location_city && (
          <View style={styles.metaItem}>
            <Ionicons name="location-outline" size={14} color={COLORS.textMuted} />
            <Text style={styles.metaText}>{program.location_city}</Text>
          </View>
        )}
        <View style={styles.metaItem}>
          <Ionicons name="people-outline" size={14} color={COLORS.textMuted} />
          <Text style={styles.metaText}>Ages {program.age_min}-{program.age_max}</Text>
        </View>
        {program.schedule && (
          <View style={styles.metaItem}>
            <Ionicons name="calendar-outline" size={14} color={COLORS.textMuted} />
            <Text style={styles.metaText} numberOfLines={1}>{program.schedule}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

export default function ExploreScreen({ navigation }) {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCost, setSelectedCost] = useState(null);

  const loadPrograms = useCallback(async () => {
    try {
      const results = await searchPrograms({
        category: selectedCategory === 'All' ? null : selectedCategory,
        cost: selectedCost === 'aid' ? null : selectedCost,
        financialAid: selectedCost === 'aid' ? true : null,
        searchText: searchText.trim() || null,
      });
      setPrograms(results);
    } catch (err) {
      console.warn('Failed to load programs:', err);
      setPrograms([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedCategory, selectedCost, searchText]);

  useEffect(() => {
    setLoading(true);
    const debounce = setTimeout(loadPrograms, 300);
    return () => clearTimeout(debounce);
  }, [loadPrograms]);

  const onRefresh = () => {
    setRefreshing(true);
    loadPrograms();
  };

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
            placeholder="Search programs, sports, skills..."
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

      {/* Cost Filter */}
      <FlatList
        horizontal
        data={COST_FILTERS}
        keyExtractor={(item) => item.label}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.costChipList}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.costChip,
              selectedCost === item.value && styles.costChipActive,
            ]}
            onPress={() => setSelectedCost(item.value)}
          >
            <Text
              style={[
                styles.costChipText,
                selectedCost === item.value && styles.costChipTextActive,
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        )}
      />

      {/* Results */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={programs}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
          }
          renderItem={({ item }) => (
            <ProgramCard
              program={item}
              onPress={() => navigation.navigate('ProgramDetail', { programId: item.id })}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="search-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No programs found</Text>
              <Text style={styles.emptyDesc}>
                Try changing your filters or search terms.
              </Text>
            </View>
          }
        />
      )}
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
  costChipList: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  costChip: {
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  costChipActive: {
    backgroundColor: COLORS.primary + '20',
    borderColor: COLORS.primary,
  },
  costChipText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    fontWeight: FONTS.weights.medium,
  },
  costChipTextActive: {
    color: COLORS.primary,
  },
  list: {
    padding: SPACING.md,
    paddingTop: 0,
  },
  card: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  catIcon: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderText: {
    flex: 1,
  },
  cardTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  cardCategory: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
  },
  costBadge: {
    borderRadius: RADIUS.full,
    paddingVertical: 2,
    paddingHorizontal: SPACING.sm,
  },
  costBadgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.semibold,
  },
  cardDesc: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: SPACING.sm,
  },
  cardMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metaText: {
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
});
