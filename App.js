import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { getOnboarded } from './src/utils/storage';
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

export default function App() {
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
      <>
        <StatusBar style="light" />
        <OnboardingScreen onComplete={() => setIsOnboarded(true)} />
      </>
    );
  }

  return (
    <NavigationContainer theme={navTheme}>
      <StatusBar style="light" />
      <AppNavigator onReset={() => setIsOnboarded(false)} />
    </NavigationContainer>
  );
}
