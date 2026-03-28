// DadApp — Push Notification Service
// Handles registration, local/scheduled notifications, and deep linking
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { supabase } from './supabase';

// ============================================================
// CONFIGURATION
// ============================================================

/**
 * Configure notification behavior and Android channel.
 * Call once at app startup (before any notification is sent).
 */
export async function setupNotifications() {
  // Set default behavior when notification is received while app is foregrounded
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });

  // Android requires a notification channel
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Default',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2563EB',
      sound: 'default',
    });

    await Notifications.setNotificationChannelAsync('messages', {
      name: 'Messages',
      description: 'Chat and mentor messages',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
    });

    await Notifications.setNotificationChannelAsync('rides', {
      name: 'Rides',
      description: 'Ride requests and updates',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
    });

    await Notifications.setNotificationChannelAsync('programs', {
      name: 'Programs',
      description: 'Program updates and reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: 'default',
    });
  }

  // Set notification categories (action buttons on iOS)
  await Notifications.setNotificationCategoryAsync('message', [
    {
      identifier: 'reply',
      buttonTitle: 'Reply',
      options: { opensAppToForeground: true },
    },
    {
      identifier: 'mark_read',
      buttonTitle: 'Mark Read',
      options: { opensAppToForeground: false },
    },
  ]);

  await Notifications.setNotificationCategoryAsync('ride_request', [
    {
      identifier: 'accept',
      buttonTitle: 'Accept',
      options: { opensAppToForeground: true },
    },
    {
      identifier: 'decline',
      buttonTitle: 'Decline',
      options: { opensAppToForeground: false, isDestructive: true },
    },
  ]);
}

// ============================================================
// REGISTRATION
// ============================================================

/**
 * Request push notification permission, get Expo push token,
 * and store it in the user's profile row.
 *
 * @param {string} userId — auth.uid of the current user
 * @returns {string|null} — the Expo push token, or null on failure
 */
export async function registerForPushNotifications(userId) {
  if (!Device.isDevice) {
    console.warn('Push notifications require a physical device');
    return null;
  }

  // Check existing permission
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  // Request if not already granted
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.warn('Push notification permission not granted');
    return null;
  }

  try {
    // Get Expo push token
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: process.env.EXPO_PUBLIC_PROJECT_ID,
    });
    const token = tokenData.data;

    // Store token in profiles table
    if (userId && token) {
      const { error } = await supabase
        .from('profiles')
        .update({ expo_push_token: token })
        .eq('id', userId);

      if (error) {
        console.warn('Failed to save push token:', error.message);
      }
    }

    return token;
  } catch (err) {
    console.warn('Failed to get push token:', err);
    return null;
  }
}

// ============================================================
// LOCAL NOTIFICATIONS
// ============================================================

/**
 * Send an immediate local notification.
 *
 * @param {string} title
 * @param {string} body
 * @param {object} [data] — custom data payload for deep linking
 * @returns {string} — notification identifier
 */
export async function sendLocalNotification(title, body, data = {}) {
  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data,
      sound: 'default',
      ...(Platform.OS === 'android' && { channelId: 'default' }),
    },
    trigger: null, // null = immediate
  });
  return id;
}

/**
 * Schedule a notification for a future time.
 *
 * @param {string} title
 * @param {string} body
 * @param {object} trigger — Expo trigger object, e.g. { seconds: 60 } or { date: new Date() }
 * @param {object} [data] — custom data payload
 * @returns {string} — notification identifier (use to cancel later)
 */
export async function scheduleNotification(title, body, trigger, data = {}) {
  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data,
      sound: 'default',
      ...(Platform.OS === 'android' && { channelId: 'default' }),
    },
    trigger,
  });
  return id;
}

/**
 * Cancel a previously scheduled notification by its identifier.
 *
 * @param {string} notificationId
 */
export async function cancelScheduledNotification(notificationId) {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

/**
 * Cancel all scheduled notifications.
 */
export async function cancelAllScheduledNotifications() {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

// ============================================================
// DEEP LINK HANDLER
// ============================================================

/**
 * Handle a notification tap — navigate to the appropriate screen
 * based on the notification data type.
 *
 * @param {object} response — Expo notification response object
 * @param {object} navigation — React Navigation ref or navigation prop
 */
export function handleNotificationResponse(response, navigation) {
  if (!response || !navigation) return;

  const data = response.notification?.request?.content?.data;
  if (!data?.type) return;

  switch (data.type) {
    case 'message':
      navigation.navigate('Chat', {
        conversationId: data.conversationId,
        title: data.senderName || 'Chat',
      });
      break;

    case 'ride_update':
      navigation.navigate('RideDetail', {
        rideId: data.rideId,
      });
      break;

    case 'mentor_request':
      navigation.navigate('MentorRequests', {
        requestId: data.requestId,
      });
      break;

    case 'gear_claim':
      navigation.navigate('GearDetail', {
        gearId: data.gearId,
      });
      break;

    case 'guardian_approval':
      navigation.navigate('GuardianApprovals', {
        approvalId: data.approvalId,
      });
      break;

    case 'program':
      navigation.navigate('ProgramDetail', {
        programId: data.programId,
      });
      break;

    default:
      // Fallback — just open the app (no specific navigation)
      break;
  }
}

// ============================================================
// NOTIFICATION LOG
// ============================================================

/**
 * Log a sent notification to the notifications_log table.
 *
 * @param {string} userId
 * @param {string} title
 * @param {string} body
 * @param {object} data
 */
export async function logNotification(userId, title, body, data = {}) {
  const { error } = await supabase.from('notifications_log').insert({
    user_id: userId,
    title,
    body,
    data,
  });

  if (error) {
    console.warn('Failed to log notification:', error.message);
  }
}

/**
 * Mark a notification as read.
 *
 * @param {string} notificationId
 */
export async function markNotificationRead(notificationId) {
  const { error } = await supabase
    .from('notifications_log')
    .update({ read_at: new Date().toISOString() })
    .eq('id', notificationId);

  if (error) {
    console.warn('Failed to mark notification read:', error.message);
  }
}

/**
 * Get the badge count (unread notifications).
 *
 * @param {string} userId
 * @returns {number}
 */
export async function getUnreadCount(userId) {
  const { count, error } = await supabase
    .from('notifications_log')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .is('read_at', null);

  if (error) {
    console.warn('Failed to get unread count:', error.message);
    return 0;
  }

  return count || 0;
}
