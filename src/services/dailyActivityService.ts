import { DailyActivityRepository } from '../database/repositories/dailyActivityRepository';
import type {
  ActivityDateRange,
  CreateDailyActivityInput,
  DailyActivity,
  UpdateDailyActivityInput,
} from '../types/activity';

export class DailyActivityService {
  private readonly repository: DailyActivityRepository;

  constructor(repository: DailyActivityRepository) {
    this.repository = repository;
  }

  createActivity(input: CreateDailyActivityInput): Promise<DailyActivity> {
    return this.repository.create(input);
  }

  getActivityById(id: string): Promise<DailyActivity | null> {
    return this.repository.findById(id);
  }

  getActivityByDate(activityDate: string): Promise<DailyActivity | null> {
    return this.repository.findByDate(activityDate);
  }

  getActivitiesInRange(range: ActivityDateRange): Promise<DailyActivity[]> {
    return this.repository.findByDateRange(range);
  }

  listActivities(): Promise<DailyActivity[]> {
    return this.repository.findAll();
  }

  updateActivity(id: string, input: UpdateDailyActivityInput): Promise<DailyActivity> {
    return this.repository.update(id, input);
  }

  saveActivityForDate(input: CreateDailyActivityInput): Promise<DailyActivity> {
    return this.repository.upsertByDate(input);
  }

  deleteActivity(id: string): Promise<boolean> {
    return this.repository.delete(id);
  }
}
