import mongoose from 'mongoose';
import { env } from './env.js';
import { models } from '../models/index.js';

let ready = false;

export async function connectDatabase(uri = env.mongoUri) {
  try {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    }
    await Promise.all(models.map((model) => model.createIndexes()));
    ready = true;
    console.log('MongoDB connected');
    return true;
  } catch (error) {
    ready = false;
    console.error(`MongoDB connection failed: ${error.message}`);
    return false;
  }
}

export function databaseStatus() {
  return ready && mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
}
