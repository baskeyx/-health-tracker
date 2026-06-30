import Anthropic from '@anthropic-ai/sdk';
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

  const client = new Anthropic();

  const prompt = `Here is my recent health and fitness data. Please analyse it and give me personalised insights.

Recent workouts (up to last 7):
${JSON.stringify(cleanWorkouts(recentWorkouts), null, 2)}

Recent nutrition intake (up to last 20 entries):
${JSON.stringify(cleanIntake(recentIntake), null, 2)}

Please provide:
1. A summary of my workout patterns and any trends you notice
2. Nutritional insights — am I hitting reasonable macro targets?
3. Any specific recommendations based on what you see`;

  process.stdout.write('\n--- Health Analysis ---\n\n');

  const stream = client.messages.stream({
    model: 'claude-opus-4-8',
    max_tokens: 2048,
    thinking: { type: 'adaptive' },
    messages: [{ role: 'user', content: prompt }],
  });

  for await (const event of stream) {
    if (event.type === 'content_block_start' && event.content_block.type === 'thinking') {
      process.stdout.write('[Thinking...]\n');
    }
    if (event.type === 'content_block_delta') {
      if (event.delta.type === 'text_delta') {
        process.stdout.write(event.delta.text);
      }
    }
  }

  process.stdout.write('\n');
  process.exit(0);
}

analyseHealth().catch((err) => {
  console.error(err);
  process.exit(1);
});
