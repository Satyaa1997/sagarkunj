import bcrypt from 'bcrypt';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { env } from '../config/environment.js';
import { Admin } from '../models/index.js';

/** Creates the first administrator. It never changes an account that already exists. */
let code = 0;
if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 12 || Buffer.byteLength(env.ADMIN_PASSWORD) > 72) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (12 to 72 characters) in server/.env, then run this again.');
  code = 1;
} else {
  await connectDatabase();
  const email = env.ADMIN_EMAIL.toLowerCase();
  if (await Admin.exists({ email })) console.log(`${email} already exists. Nothing was changed.`);
  else {
    await Admin.create({ name: 'Administrator', email, passwordHash: await bcrypt.hash(env.ADMIN_PASSWORD, 12), role: 'admin' });
    console.log(`Administrator ${email} created. You can now remove ADMIN_PASSWORD from server/.env.`);
  }
  await disconnectDatabase();
}
process.exit(code);
