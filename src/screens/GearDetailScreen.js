// DadApp — Gear Detail Screen
// View a single gear listing, claim it, or manage claims as donor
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
  getGearListing,
  claimGear,
  getClaimsForListing,
  updateClaimStatus,
} from '../services/gear';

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

function ClaimCard({ claim, onApprove, onReject }) {
  const statusColors = {
    pending: COLORS.warning,
    approved: COLORS.success,
    rejected: COLORS.error,
  };
  const statusColor = statusColors[claim.status] || COLORS.textMuted;

  return (
    <View style={styles.claimCard}>
      <View style={styles.claimHeader}>
        <View style={styles.claimAvatar}>
          <Ionicons name="person" size={18} color={COLORS.textMuted} />
        </View>
        <View style={styles.claimInfo}>
          <Text style={styles.claimName}>{claim.claimer?.name || 'Anonymous'}</Text>
          <View style={[styles.claimStatusBadge, { backgroundColor: statusColor + '20' }]}>
            <Text style={[styles.claimStatusText, { color: statusColor }]}>
              {claim.status.charAt(0).toUpperCase() + claim.status.slice(1)}
            </Text>
          </View>
        </View>
      </View>
      {claim.message && (
        <Text style={styles.claimMessage}>{claim.message}</Text>
      )}
      {claim.status === 'pending' && (
        <View style={styles.claimActions}>
          <TouchableOpacity
            style={[styles.claimBtn, styles.claimApproveBtn]}
            onPress={() => onApprove(claim.id)}
          >
            <Ionicons name="checkmark" size={16} color="#FFFFFF" />
            <Text style={styles.claimBtnText}>Approve</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.claimBtn, styles.claimRejectBtn]}
            onPress={() => onReject(claim.id)}
          >
            <Ionicons name="close" size={16} color="#FFFFFF" />
            <Text style={styles.claimBtnText}>Reject</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

export default function GearDetailScreen({ route, navigation }) {
  const { listingId } = route.params;
  const { user, isAuthenticated } = useAuth();

  const [listing, setListing] = useState(null);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [claimModalVisible, setClaimModalVisible] = useState(false);
  const [claimMessage, setClaimMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isDonor = isAuthenticated && listing?.donor_id === user?.id;

  const loadListing = useCallback(async () => {
    try {
      const data = await getGearListing(listingId);
      setListing(data);

      // If current user is the donor, load claims
      if (user?.id && data.donor_id === user.id) {
        const claimData = await getClaimsForListing(listingId, user.id);
        setClaims(claimData);
      }
    } catch (err) {
      console.warn('Failed to load listing:', err);
      Alert.alert('Error', 'Could not load this listing.');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  }, [listingId, user?.id]);

  useEffect(() => {
    loadListing();
  }, [loadListing]);

  const handleClaim = async () => {
    if (!isAuthenticated) return;
    setSubmitting(true);
    try {
      await claimGear(listingId, user.id, claimMessage.trim());
      setClaimModalVisible(false);
      setClaimMessage('');
      Alert.alert('Claim Sent!', 'The donor will be notified of your interest.');
    } catch (err) {
      console.warn('Claim failed:', err);
      Alert.alert('Error', 'Could not submit your claim. You may have already claimed this item.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (claimId) => {
    try {
      await updateClaimStatus(claimId, user.id, 'approved');
      Alert.alert('Approved!', 'The claimer has been approved for this gear.');
      loadListing();
    } catch (err) {
      console.warn('Approve failed:', err);
      Alert.alert('Error', 'Could not approve the claim.');
    }
  };

  const handleReject = async (claimId) => {
    Alert.alert('Reject Claim', 'Are you sure you want to reject this claim?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reject',
        style: 'destructive',
        onPress: async () => {
          try {
            await updateClaimStatus(claimId, user.id, 'rejected');
            loadListing();
          } catch (err) {
            console.warn('Reject failed:', err);
            Alert.alert('Error', 'Could not reject the claim.');
          }
        },
      },
    ]);
  };

  const openMap = () => {
    if (listing?.city) {
      const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(listing.city)}`;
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

  if (!listing) return null;

  const catInfo = CATEGORY_ICONS[listing.category] || { icon: 'cube-outline', color: COLORS.textMuted };
  const memberSince = listing.donor?.created_at
    ? new Date(listing.donor.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : null;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Back button */}
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>

        {/* Image placeholder */}
        <View style={[styles.heroImage, { backgroundColor: catInfo.color + '15' }]}>
          <Ionicons name={catInfo.icon} size={64} color={catInfo.color} />
          <View style={styles.heroFreeBadge}>
            <Text style={styles.heroFreeBadgeText}>FREE</Text>
          </View>
          {listing.status === 'claimed' && (
            <View style={styles.claimedOverlay}>
              <Text style={styles.claimedOverlayText}>CLAIMED</Text>
            </View>
          )}
        </View>

        {/* Title and badges */}
        <View style={styles.headerSection}>
          <Text style={styles.title}>{listing.title}</Text>
          <View style={styles.badges}>
            <ConditionBadge condition={listing.condition} />
            <View style={[styles.categoryTag, { backgroundColor: catInfo.color + '20' }]}>
              <Ionicons name={catInfo.icon} size={12} color={catInfo.color} />
              <Text style={[styles.categoryTagText, { color: catInfo.color }]}>{listing.category}</Text>
            </View>
          </View>
        </View>

        {/* Description */}
        {listing.description && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.description}>{listing.description}</Text>
          </View>
        )}

        {/* Donor Info */}
        <View style={styles.donorCard}>
          <View style={styles.donorAvatar}>
            <Ionicons name="person" size={24} color={COLORS.textMuted} />
          </View>
          <View style={styles.donorInfo}>
            <Text style={styles.donorName}>{listing.donor?.name || 'Anonymous'}</Text>
            {memberSince && (
              <Text style={styles.donorSince}>Member since {memberSince}</Text>
            )}
          </View>
          {isDonor && (
            <View style={styles.youBadge}>
              <Text style={styles.youBadgeText}>You</Text>
            </View>
          )}
        </View>

        {/* Location */}
        {listing.city && (
          <TouchableOpacity style={styles.locationCard} onPress={openMap} activeOpacity={0.7}>
            <Ionicons name="location" size={20} color={COLORS.primary} />
            <Text style={styles.locationText}>{listing.city}</Text>
            <Ionicons name="open-outline" size={16} color={COLORS.textMuted} />
          </TouchableOpacity>
        )}

        {/* Donor view: Claims list */}
        {isDonor && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Claims ({claims.length})
            </Text>
            {claims.length === 0 ? (
              <Text style={styles.noClaimsText}>No claims yet.</Text>
            ) : (
              claims.map((claim) => (
                <ClaimCard
                  key={claim.id}
                  claim={claim}
                  onApprove={handleApprove}
                  onReject={handleReject}
                />
              ))
            )}
          </View>
        )}

        {/* Spacer for bottom button */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom CTA */}
      {!isDonor && (
        <View style={styles.bottomBar}>
          {isAuthenticated ? (
            listing.status === 'active' ? (
              <TouchableOpacity
                style={styles.claimButton}
                onPress={() => setClaimModalVisible(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="hand-left" size={20} color="#FFFFFF" />
                <Text style={styles.claimButtonText}>Claim This Gear</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.claimedButton}>
                <Ionicons name="checkmark-circle" size={20} color={COLORS.textMuted} />
                <Text style={styles.claimedButtonText}>This item has been claimed</Text>
              </View>
            )
          ) : (
            <TouchableOpacity
              style={[styles.claimButton, { backgroundColor: COLORS.bgElevated }]}
              onPress={() => navigation.navigate('Auth')}
              activeOpacity={0.8}
            >
              <Ionicons name="log-in-outline" size={20} color={COLORS.text} />
              <Text style={[styles.claimButtonText, { color: COLORS.text }]}>
                Create an account to claim gear
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Claim Modal */}
      <Modal
        visible={claimModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setClaimModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Claim This Gear</Text>
              <TouchableOpacity onPress={() => setClaimModalVisible(false)}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalDesc}>
              Send a message to the donor about why you'd like this item.
            </Text>
            <TextInput
              style={styles.modalInput}
              value={claimMessage}
              onChangeText={setClaimMessage}
              placeholder="Hi! I'd love this for my kid..."
              placeholderTextColor={COLORS.textMuted}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            <TouchableOpacity
              style={[styles.modalSubmitBtn, submitting && { opacity: 0.6 }]}
              onPress={handleClaim}
              disabled={submitting}
              activeOpacity={0.8}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.modalSubmitText}>Send Claim Request</Text>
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
  heroImage: {
    width: '100%',
    height: 250,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroFreeBadge: {
    position: 'absolute',
    top: SPACING.md,
    right: SPACING.md,
    backgroundColor: '#10B981',
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  heroFreeBadgeText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.bold,
    color: '#FFFFFF',
  },
  claimedOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingVertical: SPACING.sm,
    alignItems: 'center',
  },
  claimedOverlayText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: COLORS.warning,
    letterSpacing: 2,
  },
  headerSection: {
    padding: SPACING.md,
  },
  title: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  badges: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  conditionBadge: {
    borderRadius: RADIUS.full,
    paddingVertical: 3,
    paddingHorizontal: SPACING.sm + 2,
  },
  conditionBadgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.semibold,
  },
  categoryTag: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    paddingVertical: 3,
    paddingHorizontal: SPACING.sm + 2,
    gap: 4,
  },
  categoryTagText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.semibold,
  },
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
  description: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  donorCard: {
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
  donorAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donorInfo: {
    flex: 1,
  },
  donorName: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  donorSince: {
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
  locationCard: {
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
  locationText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.text,
  },
  // Claims section
  noClaimsText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  claimCard: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  claimHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  claimAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  claimInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  claimName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
  },
  claimStatusBadge: {
    borderRadius: RADIUS.full,
    paddingVertical: 2,
    paddingHorizontal: SPACING.sm,
  },
  claimStatusText: {
    fontSize: 10,
    fontWeight: FONTS.weights.semibold,
  },
  claimMessage: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
    lineHeight: 20,
  },
  claimActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  claimBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.sm,
    gap: 4,
  },
  claimApproveBtn: {
    backgroundColor: COLORS.success,
  },
  claimRejectBtn: {
    backgroundColor: COLORS.error,
  },
  claimBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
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
  claimButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  claimButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: '#FFFFFF',
  },
  claimedButton: {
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
  claimedButtonText: {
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
