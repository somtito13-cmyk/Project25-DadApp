import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS } from '../utils/theme';
import { useAuth } from '../contexts/AuthContext';

import HomeScreen from '../screens/HomeScreen';
import SkillTreeScreen from '../screens/SkillTreeScreen';
import LessonScreen from '../screens/LessonScreen';
import EmergencyScreen from '../screens/EmergencyScreen';
import AskDadScreen from '../screens/AskDadScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ExploreScreen from '../screens/ExploreScreen';
import ProgramDetailScreen from '../screens/ProgramDetailScreen';
import GuardianDashboardScreen from '../screens/GuardianDashboardScreen';
import MessagesScreen from '../screens/MessagesScreen';
import ChatScreen from '../screens/ChatScreen';
import MentorDiscoveryScreen from '../screens/MentorDiscoveryScreen';
import MentorProfileScreen from '../screens/MentorProfileScreen';
import GearExchangeScreen from '../screens/GearExchangeScreen';
import GearDetailScreen from '../screens/GearDetailScreen';
import PostGearScreen from '../screens/PostGearScreen';
import SponsorDashboardScreen from '../screens/SponsorDashboardScreen';
import SponsorBrowseScreen from '../screens/SponsorBrowseScreen';
import RideNetworkScreen from '../screens/RideNetworkScreen';
import RideDetailScreen from '../screens/RideDetailScreen';
import OfferRideScreen from '../screens/OfferRideScreen';
import RideTrackingScreen from '../screens/RideTrackingScreen';
import PortfolioScreen from '../screens/PortfolioScreen';
import SessionLogScreen from '../screens/SessionLogScreen';
import AdminModerationScreen from '../screens/AdminModerationScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const screenOptions = {
  headerStyle: { backgroundColor: COLORS.bg },
  headerTintColor: COLORS.text,
  headerTitleStyle: { fontWeight: FONTS.weights.semibold },
  headerShadowVisible: false,
};

// ─── Kid/Teen Stack (original flow + explore tab coming in Layer 1) ───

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
        options={{ title: '', headerBackTitle: 'Back' }}
      />
      <Stack.Screen
        name="Lesson"
        component={LessonScreen}
        options={{ title: '', headerBackTitle: 'Back' }}
      />
      <Stack.Screen name="Emergency" component={EmergencyScreen} options={{ title: '' }} />
      <Stack.Screen name="ProgramDetail" component={ProgramDetailScreen} options={{ title: '', headerBackTitle: 'Back' }} />
      <Stack.Screen name="Portfolio" component={PortfolioScreen} options={{ title: 'My Portfolio', headerBackTitle: 'Back' }} />
      <Stack.Screen name="Profile" options={{ title: 'Profile' }}>
        {(props) => <ProfileScreen {...props} onReset={onReset} />}
      </Stack.Screen>
    </Stack.Navigator>
  );
}

// ─── Placeholder screens for future roles ───

function ComingSoonScreen() {
  const React = require('react');
  const { View, Text } = require('react-native');
  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <Text style={{ fontSize: 48, marginBottom: 16 }}>🚧</Text>
      <Text style={{ fontSize: 20, fontWeight: '700', color: COLORS.text, textAlign: 'center' }}>
        Coming Soon
      </Text>
      <Text style={{ fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', marginTop: 8, lineHeight: 22 }}>
        This section is being built. Check back soon for updates.
      </Text>
    </View>
  );
}

// ─── Role-based tab configurations ───

function MessagesStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name="MessagesList" component={MessagesScreen} options={{ title: 'Messages' }} />
      <Stack.Screen name="Chat" component={ChatScreen} options={({ route }) => ({ title: route.params?.title || 'Chat', headerBackTitle: 'Back' })} />
    </Stack.Navigator>
  );
}

function MentorStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name="MentorDiscovery" component={MentorDiscoveryScreen} options={{ title: 'Find a Mentor' }} />
      <Stack.Screen name="MentorProfile" component={MentorProfileScreen} options={{ title: '', headerBackTitle: 'Back' }} />
    </Stack.Navigator>
  );
}

function RideStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name="RideNetwork" component={RideNetworkScreen} options={{ title: 'Rides' }} />
      <Stack.Screen name="RideDetail" component={RideDetailScreen} options={{ title: '', headerBackTitle: 'Back' }} />
      <Stack.Screen name="OfferRide" component={OfferRideScreen} options={{ title: 'Offer a Ride', headerBackTitle: 'Back' }} />
      <Stack.Screen name="RideTracking" component={RideTrackingScreen} options={{ title: 'Live Tracking', headerBackTitle: 'Back' }} />
    </Stack.Navigator>
  );
}

function GearStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name="GearExchange" component={GearExchangeScreen} options={{ title: 'Gear Exchange' }} />
      <Stack.Screen name="GearDetail" component={GearDetailScreen} options={{ title: '', headerBackTitle: 'Back' }} />
      <Stack.Screen name="PostGear" component={PostGearScreen} options={{ title: 'Donate Gear', headerBackTitle: 'Back' }} />
    </Stack.Navigator>
  );
}

function SponsorStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name="SponsorDashboard" component={SponsorDashboardScreen} options={{ title: 'My Impact' }} />
      <Stack.Screen name="SponsorBrowse" component={SponsorBrowseScreen} options={{ title: 'Sponsor', headerBackTitle: 'Back' }} />
    </Stack.Navigator>
  );
}

function ExploreStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name="ExploreMain" component={ExploreScreen} options={{ title: 'Explore Programs' }} />
      <Stack.Screen name="ProgramDetail" component={ProgramDetailScreen} options={{ title: '', headerBackTitle: 'Back' }} />
    </Stack.Navigator>
  );
}

function KidTabs({ onReset }) {
  return (
    <Tab.Navigator screenOptions={defaultTabOptions}>
      <Tab.Screen name="Home">
        {() => <HomeStack onReset={onReset} />}
      </Tab.Screen>
      <Tab.Screen
        name="Explore"
        component={ExploreStack}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'compass' : 'compass-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Mentors"
        component={MentorStack}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'hand-left' : 'hand-left-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Ask Dad"
        component={AskDadScreen}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'chatbubbles' : 'chatbubbles-outline'} size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

function GuardianExploreStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name="ExploreMain" component={ExploreScreen} options={{ title: 'Find Programs' }} />
      <Stack.Screen name="ProgramDetail" component={ProgramDetailScreen} options={{ title: '', headerBackTitle: 'Back' }} />
    </Stack.Navigator>
  );
}

function GuardianTabs() {
  return (
    <Tab.Navigator screenOptions={defaultTabOptions}>
      <Tab.Screen
        name="Dashboard"
        component={GuardianDashboardScreen}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'grid' : 'grid-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Explore"
        component={GuardianExploreStack}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'compass' : 'compass-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Gear"
        component={GearStack}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'gift' : 'gift-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Rides"
        component={RideStack}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'car' : 'car-outline'} size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

function SessionStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name="SessionLog" component={SessionLogScreen} options={{ title: 'Log a Session' }} />
    </Stack.Navigator>
  );
}

function MentorTabs() {
  return (
    <Tab.Navigator screenOptions={defaultTabOptions}>
      <Tab.Screen
        name="Dashboard"
        component={ComingSoonScreen}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'grid' : 'grid-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Sessions"
        component={SessionStack}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'calendar' : 'calendar-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Messages"
        component={MessagesStack}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'chatbox' : 'chatbox-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ComingSoonScreen}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'person' : 'person-outline'} size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

function OrgTabs() {
  return (
    <Tab.Navigator screenOptions={defaultTabOptions}>
      <Tab.Screen
        name="Programs"
        component={ComingSoonScreen}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'list' : 'list-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Analytics"
        component={ComingSoonScreen}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'bar-chart' : 'bar-chart-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ComingSoonScreen}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'person' : 'person-outline'} size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

function SponsorTabs() {
  return (
    <Tab.Navigator screenOptions={defaultTabOptions}>
      <Tab.Screen
        name="Impact"
        component={SponsorStack}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'heart' : 'heart-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Gear"
        component={GearStack}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'gift' : 'gift-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ComingSoonScreen}
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'person' : 'person-outline'} size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

// ─── Shared tab bar styling ───

const defaultTabOptions = ({ route }) => ({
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
});

// ─── Main Navigator — routes by role ───

export default function AppNavigator({ onReset }) {
  const { role } = useAuth();

  // Default to kid tabs (works for unauthenticated / offline users too)
  switch (role) {
    case 'guardian':
      return <GuardianTabs />;
    case 'mentor':
      return <MentorTabs />;
    case 'org':
      return <OrgTabs />;
    case 'sponsor':
      return <SponsorTabs />;
    default:
      return <KidTabs onReset={onReset} />;
  }
}
