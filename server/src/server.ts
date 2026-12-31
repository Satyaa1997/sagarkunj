import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { cloudinaryReady, env, smtpReady } from './config/environment.js';
import { log } from './utils/logger.js';

await connectDatabase();
if (!cloudinaryReady) log.warn('Cloudinary is not configured: uploads are stored in server/uploads');
if (!smtpReady) log.warn('SMTP is not configured: enquiries are stored, no email is sent');

const server = createApp().listen(env.PORT, (error?: Error) => {
  if (error) { log.error('listen_failed', { error: error.message }); process.exit(1); }
  log.info(`API listening on http://localhost:${env.PORT}`);
  process.send?.('ready');
});

let closing = false;
const stop = () => {
  if (closing) return;
  closing = true;
  server.close(() => { void disconnectDatabase().finally(() => process.exit(0)); });
  setTimeout(() => process.exit(1), 10_000).unref();
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
