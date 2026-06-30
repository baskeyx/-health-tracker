import mongoose from 'mongoose';
import * as dotenv from 'dotenv';

dotenv.config();

export async function connect() {
  const { DATABASE_URL } = process.env;
  if (!DATABASE_URL) throw new Error('DATABASE_URL is not set');

  await mongoose.connect(DATABASE_URL);
  console.log('Mongoose connected');
}
