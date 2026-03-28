// DadApp — Mentor Profile Screen
// Full mentor profile with reviews and connection request flow
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Image,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { useAuth } from '../contexts/AuthContext';
import { getMentorProfile, createMentorRequest, getMyRequests } from '../services/mentors';

const SKILL_MAP = {
  hunting: { label: 'Hunting', icon: 'leaf-outline', color: '#10B981' },
  fishing: { label: 'Fishing', icon: 'fish-outline', color: '#3B82F6' },
  'auto-repair': { label: 'Auto Repair', icon: 'car-outline', color: '#EF4444' },
  woodworking: { label: 'Woodworking', icon: 'hammer-outline', color: '#F59E0B' },
  'home-maintenance': { label: 'Home Maintenance', icon: 'home-outline', color: '#8B5CF6' },
  cooking: { label: 'Cooking', icon: 'restaurant-outline', color: '#EC4899' },
  financial: { label: 'Financial', icon: 'cash-outline', color: '#10B981' },
  sports: { label: 'Sports', icon: 'football-outline', color: '#EF4444' },
  trades: { label: 'Trades', icon: 'construct-outline', color: '#F97316' },
  outdoors: { label: 'Outdoors', icon: 'trail-sign-outline', color: '#059669' },
  career: { label: 'Career', icon: 'briefcase-outline', color: '#6366F1' },
  'life-skills': { label: 'Life Skills', icon: 'bulb-outline', color: '#F59E0B' },
};

function StarRating({ rating, size = 16 }) {
  const stars = [];
  const rounded = Math.round((rating || 0) * 2) / 2;
  for (let i = 1; i <= 5; i++) {
    if (i <= rounded) {
      stars.push(<Ionicons key={i} name="star" size={size} color="#F59E0B" />);
    } else if (i - 0.5 <= rounded) {
      stars.push(<Ionicons key={i} name="star-half" size={size} color="#F59E0B" />);
    } else {
      stars.push(<Ionicons key={i} name="star-outline" size={size} color={COLORS.textMuted} />);
    }
  }
  return <View style={styles.starRow}>{stars}</View>;
}

function StatusBadge({ status }) {
  const config = {
    pending_guardian: { label: 'Pending Guardian Approval', color: COLORS.warning, icon: 'time-outline' },
    pending_mentor: { label: 'Pending Mentor Response', color: COLORS.amber, icon: 'hourglass-outline' },
    active: { label: 'Active Connection', color: COLORS.success, icon: 'checkmark-circle-outline' },
    declined: { label: 'Declined', color: COLORS.error, icon: 'close-circle-outline' },
    cancelled: { label: 'Cancelled', color: COLORS.textMuted, icon: 'ban-outline' },
  };

  const c = config[status] || config.pending_guardian;

  return (
    <View style={[styles.statusBadge, { backgroundColor: c.color + '15', borderColor: c.color + '30' }]}>
      <Ionicons name={c.icon} size={16} color={c.color} />
      <Text style={[styles.statusBadgeText, { color: c.color }]}>{c.label}</Text>
    </View>
  );
}

function ReviewCard({ review }) {
  const date = new Date(review.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <View style={styles.reviewCard}>
      <View style={styles.reviewHeader}>
        <View style={styles.reviewerInfo}>
          {review.reviewer?.avatar_url ? (
            <Image source={{ uri: review.reviewer.avatar_url }} style={styles.reviewerAvatar} />
          ) : (
            <View style={[styles.reviewerAvatar, styles.reviewerAvatarPlaceholder]}>
              <Ionicons name="person" size={12} color={COLORS.textMuted} />
            </View>
          )}
          <Text style={styles.reviewerName}>{review.reviewer?.full_name || 'Anonymous'}</Text>
        </View>
        <View style={styles.reviewMeta}>
          <StarRating rating={review.rating} size={12} />
          <Text style={styles.reviewDate}>{date}</Text>
        </View>
      </View>
      {review.comment ? (
        <Text style={styles.reviewComment}>{review.comment}</Text>
      ) : null}
    </View>
  );
}

export default function MentorProfileScreen({ route, navigation }) {
  const { mentorId } = route.params;
  const { user, profile, isAuthenticated } = useAuth();

  const [mentor, setMentor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [existingRequest, setExistingRequest] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    loadData();
  }, [mentorId]);

  const loadData = async () => {
    try {
      const mentorData = await getMentorProfile(mentorId);
      setMentor(mentorData);

      // Check for existing request if authenticated
      if (user?.id) {
        const role = profile?.role || 'youth';
        const requests = await getMyRequests(user.id, role);
        const existing = requests.find(
          (r) => r.mentor_id === mentorId && !['declined', 'cancelled'].includes(r.status)
        );
        setExistingRequest(existing || null);
      }
    } catch (err) {
      console.warn('Failed to load mentor profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestConnection = () => {
    if (!isAuthenticated) {
      Alert.alert(
        'Account Required',
        'Create an account to connect with mentors.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign Up', onPress: () => navigation.navigate('Auth') },
        ]
      );
      return;
    }
    setModalVisible(true);
  };

  const handleSendRequest = async () => {
    if (sending) return;
    setSending(true);

    try {
      // Use the current user as youth, and their guardian_id from profile
      const guardianId = profile?.guardian_id || user.id;
      const data = await createMentorRequest(user.id, mentorId, guardianId, message);
      setExistingRequest(data);
      setModalVisible(false);
      setMessage('');
      Alert.alert('Request Sent', 'Your connection request has been sent for guardian approval.');
    } catch (err) {
      Alert.alert('Error', 'Could not send request. Please try again.');
      console.warn('Request error:', err);
    } finally {
      setSending(false);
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

  if (!mentor) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <Ionicons name="alert-circle-outline" size={48} color={COLORS.textMuted} />
          <Text style={styles.errorText}>Mentor profile not found</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Back Button */}
        <TouchableOpacity style={styles.navBack} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>

        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarLarge}>
            {mentor.avatar_url ? (
              <Image source={{ uri: mentor.avatar_url }} style={styles.avatarImage} />
            ) : (
              <View style={[styles.avatarImage, styles.avatarPlaceholderLarge]}>
                <Ionicons name="person" size={40} color={COLORS.textMuted} />
              </View>
            )}
            {mentor.background_checked && (
              <View style={styles.verifiedBadgeLarge}>
                <Ionicons name="checkmark-circle" size={24} color={COLORS.success} />
              </View>
            )}
          </View>

          <Text style={styles.profileName}>{mentor.full_name}</Text>

          {mentor.background_checked && (
            <View style={styles.verifiedRow}>
              <Ionicons name="shield-checkmark" size={14} color={COLORS.success} />
              <Text style={styles.verifiedText}>Background Verified</Text>
            </View>
          )}

          {/* Rating + Sessions */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <StarRating rating={mentor.rating} size={18} />
              <Text style={styles.statValue}>
                {mentor.rating ? mentor.rating.toFixed(1) : 'New'}
              </Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{mentor.session_count || 0}</Text>
              <Text style={styles.statLabel}>Sessions</Text>
            </View>
          </View>
        </View>

        {/* Existing request status */}
        {existingRequest && (
          <View style={styles.section}>
            <StatusBadge status={existingRequest.status} />
          </View>
        )}

        {/* Bio */}
        {mentor.bio ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About</Text>
            <Text style={styles.bioText}>{mentor.bio}</Text>
          </View>
        ) : null}

        {/* Skills */}
        {mentor.skills && mentor.skills.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Skills</Text>
            <View style={styles.skillsGrid}>
              {mentor.skills.map((skill) => {
                const s = SKILL_MAP[skill] || { label: skill, icon: 'ellipse-outline', color: COLORS.primary };
                return (
                  <View key={skill} style={[styles.skillChip, { backgroundColor: s.color + '15', borderColor: s.color + '30' }]}>
                    <Ionicons name={s.icon} size={16} color={s.color} />
                    <Text style={[styles.skillChipText, { color: s.color }]}>{s.label}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Availability */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Availability</Text>
          <View style={styles.availabilityCard}>
            <Ionicons
              name={mentor.available ? 'checkmark-circle' : 'close-circle'}
              size={20}
              color={mentor.available ? COLORS.success : COLORS.error}
            />
            <Text style={[styles.availabilityText, { color: mentor.available ? COLORS.success : COLORS.error }]}>
              {mentor.available ? 'Currently Available' : 'Not Available'}
            </Text>
          </View>
          {mentor.availability_details ? (
            <Text style={styles.availabilityDetails}>{mentor.availability_details}</Text>
          ) : null}
          {mentor.city ? (
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={16} color={COLORS.textSecondary} />
              <Text style={styles.locationText}>{mentor.city}</Text>
            </View>
          ) : null}
        </View>

        {/* Reviews */}
        {mentor.reviews && mentor.reviews.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Reviews ({mentor.reviews.length})
            </Text>
            {mentor.reviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </View>
        )}

        {/* Spacer for bottom button */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom CTA */}
      <View style={styles.bottomBar}>
        {!isAuthenticated ? (
          <TouchableOpacity
            style={styles.ctaButton}
            onPress={handleRequestConnection}
            activeOpacity={0.8}
          >
            <Ionicons name="person-add" size={20} color="#fff" />
            <Text style={styles.ctaButtonText}>Create an Account to Connect</Text>
          </TouchableOpacity>
        ) : existingRequest ? (
          <View style={[styles.ctaButton, styles.ctaButtonDisabled]}>
            <Ionicons name="checkmark" size={20} color={COLORS.textMuted} />
            <Text style={[styles.ctaButtonText, { color: COLORS.textMuted }]}>
              Request Already Sent
            </Text>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.ctaButton}
            onPress={handleRequestConnection}
            activeOpacity={0.8}
          >
            <Ionicons name="person-add" size={20} color="#fff" />
            <Text style={styles.ctaButtonText}>Request Connection</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Message Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Send a Message</Text>
            <Text style={styles.modalSubtitle}>
              Introduce yourself to {mentor.full_name}. This will be sent for your guardian's approval first.
            </Text>

            <TextInput
              style={styles.modalInput}
              value={message}
              onChangeText={setMessage}
              placeholder="Hi! I'd love to learn about..."
              placeholderTextColor={COLORS.textMuted}
              multiline
              maxLength={500}
              textAlignVertical="top"
            />

            <Text style={styles.charCount}>{message.length}/500</Text>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => {
                  setModalVisible(false);
                  setMessage('');
                }}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalSend, sending && { opacity: 0.6 }]}
                onPress={handleSendRequest}
                disabled={sending}
              >
                {sending ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.modalSendText}>Send Request</Text>
                )}
              </TouchableOpacity>
            </View>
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
    padding: SPACING.xl,
  },
  errorText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  backButton: {
    marginTop: SPACING.md,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
  },
  backButtonText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: '#fff',
  },
  scrollContent: {
    paddingBottom: SPACING.xl,
  },
  navBack: {
    padding: SPACING.md,
  },

  // Profile Header
  profileHeader: {
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  avatarLarge: {
    position: 'relative',
    marginBottom: SPACING.md,
  },
  avatarImage: {
    width: 96,
    height: 96,
    borderRadius: RADIUS.full,
  },
  avatarPlaceholderLarge: {
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifiedBadgeLarge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.full,
    padding: 2,
  },
  profileName: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    textAlign: 'center',
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginTop: SPACING.xs,
  },
  verifiedText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.success,
    fontWeight: FONTS.weights.medium,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.md,
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.lg,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  statValue: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: COLORS.border,
  },
  statNumber: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.primary,
  },
  statLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
  },

  // Sections
  section: {
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  bioText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    lineHeight: 24,
  },

  // Skills
  skillsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  skillChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.xs + 2,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    gap: SPACING.xs,
  },
  skillChipText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium,
  },

  // Availability
  availabilityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  availabilityText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.medium,
  },
  availabilityDetails: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginTop: SPACING.xs,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginTop: SPACING.sm,
  },
  locationText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
  },

  // Status Badge
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: SPACING.xs,
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.xs + 2,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium,
  },

  // Reviews
  reviewCard: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  reviewerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  reviewerAvatar: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.full,
  },
  reviewerAvatarPlaceholder: {
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewerName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text,
  },
  reviewMeta: {
    alignItems: 'flex-end',
    gap: 2,
  },
  reviewDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
  },
  reviewComment: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  starRow: {
    flexDirection: 'row',
    gap: 1,
  },

  // Bottom CTA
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
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
  },
  ctaButtonDisabled: {
    backgroundColor: COLORS.bgElevated,
  },
  ctaButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: '#fff',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.bgCard,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  modalTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  modalSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  modalInput: {
    backgroundColor: COLORS.bgInput,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
    minHeight: 120,
  },
  charCount: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    textAlign: 'right',
    marginTop: SPACING.xs,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  modalCancel: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.bgElevated,
    borderRadius: RADIUS.md,
  },
  modalCancelText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.textSecondary,
  },
  modalSend: {
    flex: 2,
    alignItems: 'center',
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
  },
  modalSendText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: '#fff',
  },
});
