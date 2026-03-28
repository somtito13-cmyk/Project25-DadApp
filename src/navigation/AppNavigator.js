import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS } from '../utils/theme';

import HomeScreen from '../screens/HomeScreen';
import SkillTreeScreen from '../screens/SkillTreeScreen';
import LessonScreen from '../screens/LessonScreen';
import EmergencyScreen from '../screens/EmergencyScreen';
import AskDadScreen from '../screens/AskDadScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const screenOptions = {
  headerStyle: { backgroundColor: COLORS.bg },
  headerTintColor: COLORS.text,
  headerTitleStyle: { fontWeight: FONTS.weights.semibold },
  headerShadowVisible: false,
};

function HomeStack({ onReset }) {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="HomeMain"
        component={HomeScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="SkillTree"
        component={SkillTreeScreen}
        options={({ route }) => ({
          title: '',
          headerBackTitle: 'Back',
        })}
      />
      <Stack.Screen
        name="Lesson"
        component={LessonScreen}
        options={{ title: '', headerBackTitle: 'Back' }}
      />
      <Stack.Screen name="Emergency" component={EmergencyScreen} options={{ title: '' }} />
      <Stack.Screen
        name="Profile"
        options={{ title: 'Profile' }}
      >
        {(props) => <ProfileScreen {...props} onReset={onReset} />}
      </Stack.Screen>
    </Stack.Navigator>
  );
}

export default function AppNavigator({ onReset }) {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === 'Home') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'Ask Dad') iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
          else if (route.name === 'Emergency') iconName = focused ? 'warning' : 'warning-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.bg,
          borderTopColor: COLORS.border,
          paddingBottom: 4,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: FONTS.sizes.xs,
          fontWeight: FONTS.weights.medium,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Home">
        {() => <HomeStack onReset={onReset} />}
      </Tab.Screen>
      <Tab.Screen
        name="Ask Dad"
        component={AskDadScreen}
        options={{
          tabBarBadge: undefined,
        }}
      />
      <Tab.Screen
        name="Emergency"
        component={EmergencyScreen}
        options={{
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? 'warning' : 'warning-outline'}
              size={size}
              color={COLORS.red}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
