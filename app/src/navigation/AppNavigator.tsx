import React from 'react';
import { View, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { HomeScreen } from '../screens/HomeScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { ChatScreen } from '../screens/ChatScreen';
import { ToolsScreen } from '../screens/ToolsScreen';
import { GamesScreen } from '../screens/GamesScreen';
import { Colors } from '../theme';

export type RootStackParamList = {
  MainTabs: undefined;
  Chat: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Games: undefined;
  Tools: undefined;
  Dashboard: undefined;
  Settings: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const TAB_ICONS: Record<keyof MainTabParamList, { active: string; inactive: string }> = {
  Home:      { active: 'paw',                       inactive: 'paw-outline' },
  Games:     { active: 'puzzle',                    inactive: 'puzzle-outline' },
  Tools:     { active: 'lightning-bolt-circle',     inactive: 'lightning-bolt-outline' },
  Dashboard: { active: 'chart-areaspline',           inactive: 'chart-areaspline' },
  Settings:  { active: 'account-cog',               inactive: 'account-cog-outline' },
};

const TAB_LABELS: Record<keyof MainTabParamList, string> = {
  Home: 'Início',
  Games: 'Jogos',
  Tools: 'Ferramentas',
  Dashboard: 'Histórico',
  Settings: 'Perfil',
};

const MainTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: Colors.primary,
      tabBarInactiveTintColor: Colors.textTertiary,
      tabBarStyle: {
        height: 72,
        paddingTop: 8,
        paddingBottom: 10,
        borderTopWidth: 0,
        backgroundColor: Colors.surface,
        elevation: 16,
        shadowColor: '#6C63FF',
        shadowOpacity: 0.10,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: -4 },
      },
      tabBarLabelStyle: {
        fontSize: 10,
        fontWeight: '600',
        marginTop: 2,
      },
      tabBarIcon: ({ color, focused }) => {
        const icons = TAB_ICONS[route.name as keyof MainTabParamList];
        const iconName = focused ? icons.active : icons.inactive;
        return (
          <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
            <MaterialCommunityIcons
              name={iconName as any}
              size={focused ? 24 : 22}
              color={color}
            />
          </View>
        );
      },
      tabBarLabel: TAB_LABELS[route.name as keyof MainTabParamList],
    })}
  >
    <Tab.Screen name="Home" component={HomeScreen} />
    <Tab.Screen name="Games" component={GamesScreen} />
    <Tab.Screen name="Tools" component={ToolsScreen} />
    <Tab.Screen name="Dashboard" component={DashboardScreen} />
    <Tab.Screen name="Settings" component={SettingsScreen} />
  </Tab.Navigator>
);

export const AppNavigator: React.FC = () => (
  <NavigationContainer>
    <Stack.Navigator
      initialRouteName="MainTabs"
      screenOptions={{ headerShown: false, gestureEnabled: true }}
    >
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="Chat" component={ChatScreen} />
    </Stack.Navigator>
  </NavigationContainer>
);

const styles = StyleSheet.create({
  iconWrap: {
    width: 40,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  iconWrapActive: {
    backgroundColor: Colors.primaryLight,
  },
});
