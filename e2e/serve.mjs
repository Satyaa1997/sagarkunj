/** Starts the built site, the API and a throwaway database for the end-to-end tests. Run `npm run build` first. */
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..'), server = path.join(root, 'server'), client = path.join(root, 'client');
if (!existsSync(path.join(client, 'dist/about/index.html'))) { console.error('Run `npm run build` first.'); process.exit(1); }
const { MongoMemoryServer } = createRequire(path.join(server, 'package.json'))('mongodb-memory-server-core');
const mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000, args: ['--wiredTigerCacheSizeGB', '0.25'] } });
const api = process.env.E2E_API_PORT, web = process.env.E2E_WEB_PORT;
const env = {
  ...process.env, NODE_ENV: 'test', PORT: api, MONGODB_URI: mongo.getUri('e2e'), CLIENT_URL: `http://localhost:${web}`, JWT_SECRET: randomBytes(48).toString('hex'),
  ADMIN_EMAIL: process.env.E2E_EMAIL, ADMIN_PASSWORD: process.env.E2E_PASSWORD, API_PROXY: `http://localhost:${api}`, WEB_PORT: web,
  // Never reach real services from a test, whatever server/.env contains.
  CLOUDINARY_CLOUD_NAME: '', CLOUDINARY_API_KEY: '', CLOUDINARY_API_SECRET: '', SMTP_HOST: '', NOTIFICATION_EMAIL: '', CRM_WEBHOOK_URL: '',
};
for (const s of ['seedAdmin', 'seedContent']) { const r = spawnSync(process.execPath, ['--import', 'tsx', `src/scripts/${s}.ts`], { cwd: server, env, stdio: 'inherit' }); if (r.status) process.exit(1); }
const kids = [
  spawn(process.execPath, ['--import', 'tsx', 'src/server.ts'], { cwd: server, env, stdio: 'inherit' }),
  spawn(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'preview'], { cwd: client, env, stdio: 'inherit' }),
];
const stop = async () => { kids.forEach((k) => k.kill()); await mongo.stop(); process.exit(0); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);
