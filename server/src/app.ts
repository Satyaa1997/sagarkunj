import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { allowedOrigins, cloudinaryReady, isProduction } from './config/environment.js';
import { apiLimiter, checkOrigin, errorHandler, notFoundHandler } from './middleware/index.js';
import { api } from './routes/index.js';
import { UPLOAD_DIR } from './services/storage.js';

export function createApp() {
  const app = express();
  // One proxy (Nginx) sits in front in production; needed for correct client IPs in rate limiting.
  if (isProduction) app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
  app.use(cors({ origin: allowedOrigins, credentials: true, methods: ['GET', 'POST', 'PATCH', 'DELETE'] }));
  if (!cloudinaryReady) app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d', index: false }));
  app.use('/api', apiLimiter, checkOrigin, express.json({ limit: '200kb' }), cookieParser(), api);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
