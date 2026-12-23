import React from 'react';
import { StyleSheet, View } from 'react-native';
import { EmptyState } from '../components/EmptyState';
import { ScreenContainer } from '../components/ScreenContainer';

export function ActivityScreen() {
  return (
    <ScreenContainer>
      <View style={styles.center}>
        <EmptyState
          icon="footsteps-outline"
          title="No daily activity records yet"
          description="The daily_activities schema, date-range queries, and repository upsert layer are initialized and ready for real entries."
          footerNote="Device step-count sensors are not connected in Day 11."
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
