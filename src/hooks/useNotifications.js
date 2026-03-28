// DadApp — useNotifications Hook
// Registers for push, listens for notifications, handles deep linking
import { useState, useEffect, useRef } from 'react';
import { useNavigation } from '@react-navigation/native';
import * as Notifications from 'expo-notifications';
import { useAuth } from '../contexts/AuthContext';
import {
  registerForPushNotifications,
  handleNotificationResponse,
  setupNotifications,
} from '../services/notifications';

/**
 * Custom hook for notification lifecycle management.
 *
 * Usage: call once in your root navigator or App component.
 *
 * Returns:
 *   - expoPushToken: string | null
 *   - notification: the most recent notification received
 */
export default function useNotifications() {
  const { user } = useAuth();
  const navigation = useNavigation();
  const [expoPushToken, setExpoPushToken] = useState(null);
  const [notification, setNotification] = useState(null);

  const notificationListener = useRef(null);
  const responseListener = useRef(null);

  useEffect(() => {
    // Configure channels and categories
    setupNotifications();

    // Register for push and get token
    if (user?.id) {
      registerForPushNotifications(user.id).then((token) => {
        if (token) {
          setExpoPushToken(token);
        }
      });
    }

    // Listener: notification received while app is foregrounded
    notificationListener.current = Notifications.addNotificationReceivedListener(
      (incomingNotification) => {
        setNotification(incomingNotification);
      }
    );

    // Listener: user tapped a notification
    responseListener.current = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        handleNotificationResponse(response, navigation);
      }
    );

    // Handle case where app was opened by tapping a notification (cold start)
    Notifications.getLastNotificationResponseAsync().then((lastResponse) => {
      if (lastResponse) {
        handleNotificationResponse(lastResponse, navigation);
      }
    });

    // Cleanup listeners on unmount
    return () => {
      if (notificationListener.current) {
        Notifications.removeNotificationSubscription(notificationListener.current);
      }
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, [user?.id, navigation]);

  return { expoPushToken, notification };
}
