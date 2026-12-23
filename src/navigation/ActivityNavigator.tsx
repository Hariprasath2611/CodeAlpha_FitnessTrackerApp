import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { COLORS, FONT_SIZE } from '../constants/theme';
import { ActivityScreen } from '../screens/ActivityScreen';
import { AddActivityScreen } from '../screens/AddActivityScreen';
import { EditActivityScreen } from '../screens/EditActivityScreen';
import type { ActivityStackParamList } from './types';

const Stack = createNativeStackNavigator<ActivityStackParamList>();

export function ActivityNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: COLORS.surface,
        },
        headerTitleStyle: {
          fontSize: FONT_SIZE.lg,
          fontWeight: '600',
          color: COLORS.text,
        },
        headerTintColor: COLORS.primary,
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen
        name="ActivityHistory"
        component={ActivityScreen}
        options={{ title: 'Activity' }}
      />
      <Stack.Screen
        name="AddActivity"
        component={AddActivityScreen}
        options={{ title: 'Add Activity' }}
      />
      <Stack.Screen
        name="EditActivity"
        component={EditActivityScreen}
        options={{ title: 'Edit Activity' }}
      />
    </Stack.Navigator>
  );
}
