import React, { useState, useEffect, useRef } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from './src/contexts/AuthContext';
import { getOnboarded } from './src/utils/storage';
import { useNotifications } from './src/hooks/useNotifications';
import OnboardingScreen from './src/screens/OnboardingScreen';
import AppNavigator from './src/navigation/AppNavigator';

const navTheme = {
  dark: true,
  colors: {
    primary: '#2563EB',
    background: '#0F172A',
    card: '#0F172A',
    text: '#F8FAFC',
    border: '#334155',
    notification: '#EF4444',
  },
};

function NotificationHandler({ navigationRef }) {
  useNotifications(navigationRef);
  return null;
}

export default function App() {
  const navigationRef = useRef(null);
  const [isOnboarded, setIsOnboarded] = useState(null);

  useEffect(() => {
    (async () => {
      const onboarded = await getOnboarded();
      setIsOnboarded(onboarded);
    })();
  }, []);

  // Loading state
  if (isOnboarded === null) return null;

  if (!isOnboarded) {
    return (
      <AuthProvider>
        <StatusBar style="light" />
        <OnboardingScreen onComplete={() => setIsOnboarded(true)} />
      </AuthProvider>
    );
  }

  return (
    <AuthProvider>
      <NavigationContainer theme={navTheme} ref={navigationRef}>
        <StatusBar style="light" />
        <NotificationHandler navigationRef={navigationRef} />
        <AppNavigator onReset={() => setIsOnboarded(false)} />
      </NavigationContainer>
    </AuthProvider>
  );
}
