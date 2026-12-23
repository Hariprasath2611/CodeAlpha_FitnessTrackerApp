import React from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { DailyActivityForm } from '../components/DailyActivityForm';
import { ScreenContainer } from '../components/ScreenContainer';
import { useDatabaseContext } from '../context/DatabaseContext';
import type { ActivityStackParamList } from '../navigation/types';
import type { CreateDailyActivityInput } from '../types/activity';
import { DatabaseError } from '../utils/errors';

type AddActivityScreenProps = NativeStackScreenProps<ActivityStackParamList, 'AddActivity'>;

export function AddActivityScreen({ navigation }: AddActivityScreenProps) {
  const { context, notifyActivitiesChanged } = useDatabaseContext();

  const handleSave = async (input: CreateDailyActivityInput): Promise<void> => {
    if (!context) {
      throw new Error('Database is not initialized.');
    }

    try {
      await context.dailyActivityService.createActivity(input);
      notifyActivitiesChanged();
      navigation.goBack();
    } catch (error) {
      if (error instanceof DatabaseError && error.dbCode === 'CONSTRAINT_VIOLATION') {
        throw new Error(
          `An activity record already exists for ${input.activityDate}. Edit the existing entry instead of overwriting it.`,
        );
      }
      throw error;
    }
  };

  return (
    <ScreenContainer>
      <DailyActivityForm
        submitLabel="Save Activity"
        onSubmit={handleSave}
        onCancel={() => navigation.goBack()}
      />
    </ScreenContainer>
  );
}
