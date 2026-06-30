import { connect } from './db';
import { WorkoutModel } from './models/activity';
import type { Workout } from './types/activity';

async function seed() {
  await connect();

  const workout: Workout = {
    date: new Date('2026-06-29'),
    notes: 'Morning gym session',
    activities: [
      {
        type: 'treadmill',
        category: 'cardio',
        durationSeconds: 842,
        segments: [{ distanceM: 3000, speedKmh: 13 }],
      },
      {
        type: 'treadmill_walk',
        category: 'cardio',
        purpose: 'cool_down',
        durationSeconds: 334,
        segments: [{ distanceM: 500, speedKmh: 5.4 }],
      },
      {
        type: 'ankle_rotations',
        category: 'mobility',
        sets: [{ reps: 20, side: 'each' }],
      },
      {
        type: 'wall_stretch_upper_calf',
        category: 'mobility',
        sets: [{ durationSeconds: 10, side: 'each' }],
      },
      {
        type: 'quad_stretch',
        category: 'mobility',
        sets: [{ durationSeconds: 10, side: 'each' }],
      },
      {
        type: 'lateral_lunges',
        category: 'mobility',
        sets: [{ durationSeconds: 10, side: 'each' }],
      },
      {
        type: 'dumbbell_chest_press',
        category: 'strength',
        sets: [
          { reps: 8, weightKg: 15, side: 'each' },
          { reps: 8, weightKg: 17.5, side: 'each' },
          { reps: 8, weightKg: 20, side: 'each' },
          { reps: 8, weightKg: 22.5, side: 'each' },
          { reps: 4, weightKg: 25, side: 'each' },
        ],
      },
      {
        type: 'tricep_pushdown',
        category: 'strength',
        sets: [
          { reps: 8, weightKg: 11.5, side: 'both', level: 5 },
          { reps: 8, weightKg: 16.1, side: 'both', level: 7 },
          { reps: 8, weightKg: 22.9, side: 'both', level: 9 },
          { reps: 8, weightKg: 27.4, side: 'both', level: 10 },
          { reps: 8, weightKg: 31.9, side: 'both', level: 11 },
          { reps: 8, weightKg: 36.4, side: 'both', level: 12 },
          { reps: 4, weightKg: 40.9, side: 'both', level: 13 },
        ],
      },
    ],
  };

  await WorkoutModel.insertMany([workout]);
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
