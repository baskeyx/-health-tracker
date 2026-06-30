// Strip agent-internal fields before passing data to analysis prompts
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function cleanWorkouts(workouts: any[]) {
  return workouts.map((w) => ({
    ...w,
    activities: w.activities?.map(({ confidence: _c, eval: _e, ...rest }: any) => rest),
  }));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function cleanIntake(intake: any[]) {
  return intake.map((entry) => ({
    ...entry,
    items: entry.items?.map(({ confidence: _c, eval: _e, ...rest }: any) => rest),
  }));
}
