import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { COLORS, FONT_SIZE } from '../constants/theme';
import { DashboardScreen } from '../screens/DashboardScreen';
import { ProgressScreen } from '../screens/ProgressScreen';
import type { DatabaseState } from '../types/database';
import { ActivityNavigator } from './ActivityNavigator';
import { SettingsNavigator } from './SettingsNavigator';
import type { RootTabParamList } from './types';
import { WorkoutsNavigator } from './WorkoutsNavigator';

const Tab = createBottomTabNavigator<RootTabParamList>();

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

function getTabIconName(routeName: keyof RootTabParamList, focused: boolean): IoniconName {
  switch (routeName) {
    case 'Dashboard':
      return focused ? 'grid' : 'grid-outline';
    case 'Workouts':
      return focused ? 'barbell' : 'barbell-outline';
    case 'Activity':
      return focused ? 'footsteps' : 'footsteps-outline';
    case 'Progress':
      return focused ? 'stats-chart' : 'stats-chart-outline';
    case 'Settings':
      return focused ? 'settings' : 'settings-outline';
  }
}

interface RootNavigatorProps {
  readonly databaseState: DatabaseState;
}

export function RootNavigator({ databaseState }: RootNavigatorProps) {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerStyle: {
            backgroundColor: COLORS.surface,
          },
          headerTitleStyle: {
            fontSize: FONT_SIZE.lg,
            fontWeight: '600',
            color: COLORS.text,
          },
          headerShadowVisible: false,
          tabBarActiveTintColor: COLORS.primary,
          tabBarInactiveTintColor: COLORS.textMuted,
          tabBarStyle: {
            backgroundColor: COLORS.surface,
            borderTopColor: COLORS.border,
          },
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={getTabIconName(route.name, focused)} size={size} color={color} />
          ),
        })}
      >
        <Tab.Screen name="Dashboard" options={{ title: 'Overview' }}>
          {({ navigation }) => (
            <DashboardScreen
              databaseState={databaseState}
              onOpenWorkouts={() =>
                navigation.navigate('Workouts', { screen: 'WorkoutHistory' })
              }
              onAddWorkout={() =>
                navigation.navigate('Workouts', { screen: 'AddWorkout' })
              }
              onSelectWorkout={(workout) =>
                navigation.navigate('Workouts', {
                  screen: 'EditWorkout',
                  params: { workoutId: workout.id },
                })
              }
              onOpenActivity={() =>
                navigation.navigate('Activity', { screen: 'ActivityHistory' })
              }
              onAddActivity={() =>
                navigation.navigate('Activity', { screen: 'AddActivity' })
              }
              onOpenProgress={() => navigation.navigate('Progress')}
              onOpenGoals={() => navigation.navigate('Settings', { screen: 'Goals' })}
            />
          )}
        </Tab.Screen>
        <Tab.Screen
          name="Workouts"
          component={WorkoutsNavigator}
          options={{ title: 'Workouts', headerShown: false }}
        />
        <Tab.Screen
          name="Activity"
          component={ActivityNavigator}
          options={{ title: 'Activity', headerShown: false }}
        />
        <Tab.Screen name="Progress" options={{ title: 'Progress' }}>
          {({ navigation }) => (
            <ProgressScreen
              onAddWorkout={() => navigation.navigate('Workouts', { screen: 'AddWorkout' })}
              onAddActivity={() => navigation.navigate('Activity', { screen: 'AddActivity' })}
            />
          )}
        </Tab.Screen>
        <Tab.Screen
          name="Settings"
          component={SettingsNavigator}
          options={{ title: 'Settings', headerShown: false }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
