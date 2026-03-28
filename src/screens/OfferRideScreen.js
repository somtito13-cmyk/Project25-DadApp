// DadApp — Offer Ride Screen
// Form to create a new ride offering
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { useAuth } from '../contexts/AuthContext';
import { createRide } from '../services/rides';

const EVENT_TYPES = [
  { name: 'Practice', icon: 'fitness-outline', color: '#10B981' },
  { name: 'Game', icon: 'trophy-outline', color: '#F59E0B' },
  { name: 'Mentor Session', icon: 'people-outline', color: '#6366F1' },
  { name: 'Program', icon: 'calendar-outline', color: '#3B82F6' },
  { name: 'Other', icon: 'ellipsis-horizontal-outline', color: '#8B5CF6' },
];

export default function OfferRideScreen({ navigation }) {
  const { user, isAuthenticated } = useAuth();

  const [eventType, setEventType] = useState(null);
  const [pickupAddress, setPickupAddress] = useState('');
  const [pickupCity, setPickupCity] = useState('');
  const [dropoffAddress, setDropoffAddress] = useState('');
  const [dropoffCity, setDropoffCity] = useState('');
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [seatsAvailable, setSeatsAvailable] = useState('2');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) setDate(selectedDate);
  };

  const handleTimeChange = (event, selectedTime) => {
    setShowTimePicker(false);
    if (selectedTime) setTime(selectedTime);
  };

  const handleSubmit = async () => {
    if (!isAuthenticated) {
      Alert.alert('Sign In Required', 'You need to sign in to offer a ride.');
      return;
    }

    // Validation
    if (!eventType) {
      Alert.alert('Missing Info', 'Please select an event type.');
      return;
    }
    if (!pickupCity.trim()) {
      Alert.alert('Missing Info', 'Please enter a pickup city.');
      return;
    }
    if (!dropoffCity.trim()) {
      Alert.alert('Missing Info', 'Please enter a dropoff city.');
      return;
    }
    const seats = parseInt(seatsAvailable, 10);
    if (!seats || seats < 1 || seats > 10) {
      Alert.alert('Invalid Seats', 'Please enter a number between 1 and 10.');
      return;
    }

    // Combine date and time
    const departureTime = new Date(date);
    departureTime.setHours(time.getHours(), time.getMinutes(), 0, 0);

    if (departureTime < new Date()) {
      Alert.alert('Invalid Time', 'Departure time must be in the future.');
      return;
    }

    setSubmitting(true);
    try {
      await createRide(user.id, {
        eventType,
        pickupAddress: pickupAddress.trim() || null,
        pickupCity: pickupCity.trim(),
        dropoffAddress: dropoffAddress.trim() || null,
        dropoffCity: dropoffCity.trim(),
        departureTime: departureTime.toISOString(),
        seatsAvailable: seats,
        notes: notes.trim() || null,
      });
      Alert.alert('Ride Created!', 'Your ride has been posted. Riders can now request to join.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      console.warn('Create ride failed:', err);
      Alert.alert('Error', 'Could not create the ride. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const dateStr = date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timeStr = time.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Offer a Ride</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Event Type Picker */}
        <Text style={styles.label}>Event Type</Text>
        <View style={styles.eventGrid}>
          {EVENT_TYPES.map((et) => (
            <TouchableOpacity
              key={et.name}
              style={[
                styles.eventOption,
                eventType === et.name && { backgroundColor: et.color + '20', borderColor: et.color },
              ]}
              onPress={() => setEventType(et.name)}
            >
              <Ionicons
                name={et.icon}
                size={24}
                color={eventType === et.name ? et.color : COLORS.textMuted}
              />
              <Text
                style={[
                  styles.eventOptionText,
                  eventType === et.name && { color: et.color },
                ]}
              >
                {et.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Pickup */}
        <Text style={styles.label}>Pickup Location</Text>
        <View style={styles.inputGroup}>
          <View style={styles.inputRow}>
            <View style={[styles.inputIcon, { backgroundColor: COLORS.success + '20' }]}>
              <Ionicons name="location" size={16} color={COLORS.success} />
            </View>
            <TextInput
              style={styles.input}
              value={pickupCity}
              onChangeText={setPickupCity}
              placeholder="City (required)"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
          <TextInput
            style={styles.inputFull}
            value={pickupAddress}
            onChangeText={setPickupAddress}
            placeholder="Street address (optional)"
            placeholderTextColor={COLORS.textMuted}
          />
        </View>

        {/* Dropoff */}
        <Text style={styles.label}>Dropoff Location</Text>
        <View style={styles.inputGroup}>
          <View style={styles.inputRow}>
            <View style={[styles.inputIcon, { backgroundColor: COLORS.error + '20' }]}>
              <Ionicons name="location" size={16} color={COLORS.error} />
            </View>
            <TextInput
              style={styles.input}
              value={dropoffCity}
              onChangeText={setDropoffCity}
              placeholder="City (required)"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
          <TextInput
            style={styles.inputFull}
            value={dropoffAddress}
            onChangeText={setDropoffAddress}
            placeholder="Street address (optional)"
            placeholderTextColor={COLORS.textMuted}
          />
        </View>

        {/* Date & Time */}
        <Text style={styles.label}>Date & Time</Text>
        <View style={styles.dateTimeRow}>
          <TouchableOpacity
            style={styles.dateTimeBtn}
            onPress={() => setShowDatePicker(true)}
          >
            <Ionicons name="calendar-outline" size={18} color={COLORS.primary} />
            <Text style={styles.dateTimeText}>{dateStr}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.dateTimeBtn}
            onPress={() => setShowTimePicker(true)}
          >
            <Ionicons name="time-outline" size={18} color={COLORS.primary} />
            <Text style={styles.dateTimeText}>{timeStr}</Text>
          </TouchableOpacity>
        </View>

        {showDatePicker && (
          <DateTimePicker
            value={date}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleDateChange}
            minimumDate={new Date()}
            themeVariant="dark"
          />
        )}
        {showTimePicker && (
          <DateTimePicker
            value={time}
            mode="time"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleTimeChange}
            themeVariant="dark"
          />
        )}

        {/* Seats */}
        <Text style={styles.label}>Seats Available</Text>
        <View style={styles.seatsRow}>
          <TouchableOpacity
            style={styles.seatBtn}
            onPress={() => {
              const n = Math.max(1, parseInt(seatsAvailable, 10) - 1 || 1);
              setSeatsAvailable(String(n));
            }}
          >
            <Ionicons name="remove" size={20} color={COLORS.text} />
          </TouchableOpacity>
          <TextInput
            style={styles.seatsInput}
            value={seatsAvailable}
            onChangeText={setSeatsAvailable}
            keyboardType="number-pad"
            maxLength={2}
          />
          <TouchableOpacity
            style={styles.seatBtn}
            onPress={() => {
              const n = Math.min(10, parseInt(seatsAvailable, 10) + 1 || 2);
              setSeatsAvailable(String(n));
            }}
          >
            <Ionicons name="add" size={20} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        {/* Notes */}
        <Text style={styles.label}>Notes (optional)</Text>
        <TextInput
          style={styles.notesInput}
          value={notes}
          onChangeText={setNotes}
          placeholder="Any extra info for riders..."
          placeholderTextColor={COLORS.textMuted}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
        />

        {/* Submit */}
        <TouchableOpacity
          style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
          onPress={handleSubmit}
          disabled={submitting}
          activeOpacity={0.8}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="car" size={20} color="#FFFFFF" />
              <Text style={styles.submitText}>Post Ride</Text>
            </>
          )}
        </TouchableOpacity>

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
  label: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
    marginTop: SPACING.md,
  },
  // Event type grid
  eventGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  eventOption: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    minWidth: 90,
    gap: SPACING.xs,
  },
  eventOptionText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.medium,
    color: COLORS.textMuted,
  },
  // Input group
  inputGroup: {
    gap: SPACING.sm,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
    paddingLeft: SPACING.sm,
  },
  inputIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
    paddingVertical: SPACING.sm + 2,
    paddingRight: SPACING.md,
  },
  inputFull: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
  },
  // Date/time
  dateTimeRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  dateTimeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
  },
  dateTimeText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text,
    fontWeight: FONTS.weights.medium,
  },
  // Seats
  seatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  seatBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatsInput: {
    width: 60,
    textAlign: 'center',
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: SPACING.sm,
  },
  // Notes
  notesInput: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
    minHeight: 80,
  },
  // Submit
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    marginTop: SPACING.lg,
    gap: SPACING.sm,
  },
  submitText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: '#FFFFFF',
  },
});
