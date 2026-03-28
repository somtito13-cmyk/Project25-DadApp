// DadApp — Mentor Discovery Screen
// Browse and search available mentors with skill-based filtering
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
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { searchMentors } from '../services/mentors';

const SKILL_FILTERS = [
  { key: 'all', label: 'All', icon: 'apps-outline', color: COLORS.primary },
  { key: 'hunting', label: 'Hunting', icon: 'leaf-outline', color: '#10B981' },
  { key: 'fishing', label: 'Fishing', icon: 'fish-outline', color: '#3B82F6' },
  { key: 'auto-repair', label: 'Auto Repair', icon: 'car-outline', color: '#EF4444' },
  { key: 'woodworking', label: 'Woodworking', icon: 'hammer-outline', color: '#F59E0B' },
  { key: 'home-maintenance', label: 'Home', icon: 'home-outline', color: '#8B5CF6' },
  { key: 'cooking', label: 'Cooking', icon: 'restaurant-outline', color: '#EC4899' },
  { key: 'financial', label: 'Financial', icon: 'cash-outline', color: '#10B981' },
  { key: 'sports', label: 'Sports', icon: 'football-outline', color: '#EF4444' },
  { key: 'trades', label: 'Trades', icon: 'construct-outline', color: '#F97316' },
  { key: 'outdoors', label: 'Outdoors', icon: 'trail-sign-outline', color: '#059669' },
  { key: 'career', label: 'Career', icon: 'briefcase-outline', color: '#6366F1' },
  { key: 'life-skills', label: 'Life Skills', icon: 'bulb-outline', color: '#F59E0B' },
];

function StarRating({ rating }) {
  const stars = [];
  const rounded = Math.round((rating || 0) * 2) / 2; // round to nearest 0.5
  for (let i = 1; i <= 5; i++) {
    if (i <= rounded) {
      stars.push(<Ionicons key={i} name="star" size={14} color="#F59E0B" />);
    } else if (i - 0.5 <= rounded) {
      stars.push(<Ionicons key={i} name="star-half" size={14} color="#F59E0B" />);
    } else {
      stars.push(<Ionicons key={i} name="star-outline" size={14} color={COLORS.textMuted} />);
    }
  }
  return <View style={styles.starRow}>{stars}</View>;
}

function SkillTag({ skill }) {
  const filter = SKILL_FILTERS.find((f) => f.key === skill);
  const color = filter?.color || COLORS.primary;
  const label = filter?.label || skill;

  return (
    <View style={[styles.skillTag, { backgroundColor: color + '15', borderColor: color + '30' }]}>
      <Text style={[styles.skillTagText, { color }]}>{label}</Text>
    </View>
  );
}

function MentorCard({ mentor, onPress }) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.cardHeader}>
        {/* Avatar */}
        <View style={styles.avatarContainer}>
          {mentor.avatar_url ? (
            <Image source={{ uri: mentor.avatar_url }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Ionicons name="person" size={24} color={COLORS.textMuted} />
            </View>
          )}
          {mentor.background_checked && (
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
            </View>
          )}
        </View>

        {/* Name + Rating */}
        <View style={styles.cardHeaderText}>
          <View style={styles.nameRow}>
            <Text style={styles.cardName} numberOfLines={1}>{mentor.full_name}</Text>
          </View>
          <View style={styles.ratingRow}>
            <StarRating rating={mentor.rating} />
            <Text style={styles.ratingText}>
              {mentor.rating ? mentor.rating.toFixed(1) : 'New'}
            </Text>
          </View>
        </View>

        {/* Session count */}
        <View style={styles.sessionBadge}>
          <Text style={styles.sessionCount}>{mentor.session_count || 0}</Text>
          <Text style={styles.sessionLabel}>sessions</Text>
        </View>
      </View>

      {/* Skills */}
      {mentor.skills && mentor.skills.length > 0 && (
        <View style={styles.skillsRow}>
          {mentor.skills.slice(0, 4).map((skill) => (
            <SkillTag key={skill} skill={skill} />
          ))}
          {mentor.skills.length > 4 && (
            <View style={[styles.skillTag, { backgroundColor: COLORS.bgElevated }]}>
              <Text style={[styles.skillTagText, { color: COLORS.textMuted }]}>
                +{mentor.skills.length - 4}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Location */}
      {mentor.city && (
        <View style={styles.cardMeta}>
          <Ionicons name="location-outline" size={14} color={COLORS.textMuted} />
          <Text style={styles.metaText}>{mentor.city}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function MentorDiscoveryScreen({ navigation }) {
  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [selectedSkill, setSelectedSkill] = useState('all');

  const loadMentors = useCallback(async () => {
    try {
      const skills = selectedSkill === 'all' ? [] : [selectedSkill];
      const results = await searchMentors({
        skills,
        city: searchText.trim() || null,
        available: true,
        limit: 30,
        offset: 0,
      });
      setMentors(results);
    } catch (err) {
      console.warn('Failed to load mentors:', err);
      setMentors([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedSkill, searchText]);

  useEffect(() => {
    setLoading(true);
    const debounce = setTimeout(loadMentors, 300);
    return () => clearTimeout(debounce);
  }, [loadMentors]);

  const onRefresh = () => {
    setRefreshing(true);
    loadMentors();
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Find a Mentor</Text>
        <Text style={styles.headerSubtitle}>Verified mentors ready to help</Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Search by city or name..."
            placeholderTextColor={COLORS.textMuted}
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Skill Filter Chips */}
      <FlatList
        horizontal
        data={SKILL_FILTERS}
        keyExtractor={(item) => item.key}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipList}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.chip,
              selectedSkill === item.key && {
                backgroundColor: item.color + '20',
                borderColor: item.color,
              },
            ]}
            onPress={() => setSelectedSkill(item.key)}
          >
            <Ionicons
              name={item.icon}
              size={16}
              color={selectedSkill === item.key ? item.color : COLORS.textMuted}
            />
            <Text
              style={[
                styles.chipText,
                selectedSkill === item.key && { color: item.color },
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
          data={mentors}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.primary}
            />
          }
          renderItem={({ item }) => (
            <MentorCard
              mentor={item}
              onPress={() => navigation.navigate('MentorProfile', { mentorId: item.id })}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="people-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No mentors found</Text>
              <Text style={styles.emptyDesc}>
                Try changing your filters or search a different city.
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
  header: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xs,
  },
  headerTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
  },
  headerSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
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
  avatarContainer: {
    position: 'relative',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
  },
  avatarPlaceholder: {
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.full,
  },
  cardHeaderText: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  cardName: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginTop: 2,
  },
  starRow: {
    flexDirection: 'row',
    gap: 1,
  },
  ratingText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textSecondary,
    fontWeight: FONTS.weights.medium,
  },
  sessionBadge: {
    alignItems: 'center',
    backgroundColor: COLORS.primary + '15',
    borderRadius: RADIUS.sm,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
  },
  sessionCount: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.primary,
  },
  sessionLabel: {
    fontSize: 10,
    color: COLORS.primary,
    fontWeight: FONTS.weights.medium,
  },
  skillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  skillTag: {
    borderRadius: RADIUS.full,
    paddingVertical: 3,
    paddingHorizontal: SPACING.sm,
    borderWidth: 1,
  },
  skillTagText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.medium,
  },
  cardMeta: {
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
