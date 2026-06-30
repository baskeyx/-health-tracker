import OpenAI from 'openai';
import * as dotenv from 'dotenv';
import { connect } from '../db';
import { WorkoutModel } from '../models/activity';
import { IntakeModel } from '../models/intake';
import { cleanWorkouts, cleanIntake } from './utils';

dotenv.config();

async function analyseHealth() {
  await connect();

  const [recentWorkouts, recentIntake] = await Promise.all([
    WorkoutModel.find().sort({ date: -1 }).limit(7).lean(),
    IntakeModel.find().sort({ date: -1 }).limit(20).lean(),
  ]);

  if (recentWorkouts.length === 0 && recentIntake.length === 0) {
    console.log('No data found — run seed scripts first.');
    process.exit(0);
  }

  const client = new OpenAI();

  const prompt = `Here is my recent health and fitness data. Please analyse it and give me personalised insights.

Recent workouts (up to last 7):
${JSON.stringify(cleanWorkouts(recentWorkouts), null, 2)}

Recent nutrition intake (up to last 20 entries):
${JSON.stringify(cleanIntake(recentIntake), null, 2)}

Please provide:
1. A summary of my workout patterns and any trends you notice
2. Nutritional insights — am I hitting reasonable macro targets?
3. Any specific recommendations based on what you see`;

  process.stdout.write('\n--- Health Analysis (OpenAI) ---\n\n');

  const stream = await client.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    stream: true,
  });

  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content;
    if (content) process.stdout.write(content);
  }

  process.stdout.write('\n');
  process.exit(0);
}

analyseHealth().catch((err) => {
  console.error(err);
  process.exit(1);
});
