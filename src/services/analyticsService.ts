import type { AnalyticsLoadResult } from '../types/analytics';
import { getErrorMessage } from '../utils/errors';
import { DailyActivityService } from './dailyActivityService';
import { WorkoutService } from './workoutService';

/**
 * Loads workout and daily activity records through existing services using
 * Promise.allSettled so a failure in one source is reported explicitly rather
 * than silently producing misleading combined metrics.
 */
export class AnalyticsService {
  private readonly workoutService: WorkoutService;
  private readonly dailyActivityService: DailyActivityService;

  constructor(workoutService: WorkoutService, dailyActivityService: DailyActivityService) {
    this.workoutService = workoutService;
    this.dailyActivityService = dailyActivityService;
  }

  async loadAnalyticsSources(): Promise<AnalyticsLoadResult> {
    const [workoutsResult, activitiesResult] = await Promise.allSettled([
      this.workoutService.listWorkouts(),
      this.dailyActivityService.listActivities(),
    ]);

    return {
      workouts: workoutsResult.status === 'fulfilled' ? workoutsResult.value : [],
      activities: activitiesResult.status === 'fulfilled' ? activitiesResult.value : [],
      workoutsError:
        workoutsResult.status === 'rejected'
          ? getErrorMessage(workoutsResult.reason, 'Failed to load workout records.')
          : null,
      activitiesError:
        activitiesResult.status === 'rejected'
          ? getErrorMessage(activitiesResult.reason, 'Failed to load daily activity records.')
          : null,
    };
  }
}
