import { WorkoutRepository } from '../database/repositories/workoutRepository';
import type {
  CreateWorkoutInput,
  UpdateWorkoutInput,
  Workout,
  WorkoutQueryOptions,
} from '../types/workout';

export class WorkoutService {
  private readonly repository: WorkoutRepository;

  constructor(repository: WorkoutRepository) {
    this.repository = repository;
  }

  createWorkout(input: CreateWorkoutInput): Promise<Workout> {
    return this.repository.create(input);
  }

  getWorkoutById(id: string): Promise<Workout | null> {
    return this.repository.findById(id);
  }

  getWorkoutsByDate(workoutDate: string): Promise<Workout[]> {
    return this.repository.findByDate(workoutDate);
  }

  listWorkouts(options?: WorkoutQueryOptions): Promise<Workout[]> {
    return this.repository.findAll(options);
  }

  updateWorkout(id: string, input: UpdateWorkoutInput): Promise<Workout> {
    return this.repository.update(id, input);
  }

  deleteWorkout(id: string): Promise<boolean> {
    return this.repository.delete(id);
  }
}
