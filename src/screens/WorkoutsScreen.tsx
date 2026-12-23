import React from 'react';
import { StyleSheet, View } from 'react-native';
import { EmptyState } from '../components/EmptyState';
import { ScreenContainer } from '../components/ScreenContainer';

export function WorkoutsScreen() {
  return (
    <ScreenContainer>
      <View style={styles.center}>
        <EmptyState
          icon="barbell-outline"
          title="No workouts logged yet"
          description="The SQLite workouts table, indexes, validation rules, and repository CRUD methods are initialized and ready."
          footerNote="Interactive workout logging UI is scheduled for Day 12."
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
  },
});
