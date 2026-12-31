import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { env } from './environment.js';
import { log } from '../utils/logger.js';

mongoose.set('strictQuery', true);
// Operator injection is stopped earlier: every query and body passes a Zod schema that only lets plain values through.

const LOCAL_PORT = 27099;
let stopLocal: (() => Promise<unknown>) | undefined;

/** Development only: a real mongod with its data kept in server/.data, so the site runs without any setup. */
async function localUri(): Promise<string> {
  const uri = `mongodb://127.0.0.1:${LOCAL_PORT}/sagar-kunj`;
  try {
    // Reuse the instance that `npm run dev` already started (seed scripts run beside it).
    const probe = await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 700 }).asPromise();
    await probe.close();
    return uri;
  } catch {
    const { MongoMemoryServer } = await import('mongodb-memory-server-core');
    const dbPath = path.resolve('.data');
    await mkdir(dbPath, { recursive: true });
    log.info('MONGODB_URI is empty: starting a local development MongoDB (the first run downloads it)');
    const server = await MongoMemoryServer.create({
      instance: { port: LOCAL_PORT, launchTimeout: 60_000, dbPath, storageEngine: 'wiredTiger', dbName: 'sagar-kunj', args: ['--wiredTigerCacheSizeGB', '0.25'] },
    });
    stopLocal = () => server.stop({ doCleanup: false });
    return uri;
  }
}

export async function connectDatabase(uri = env.MONGODB_URI): Promise<void> {
  await mongoose.connect(uri ?? (await localUri()), { serverSelectionTimeoutMS: 10_000 });
  log.info('MongoDB connected');
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  await stopLocal?.();
}
