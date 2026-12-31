// pm2 start deployment/ecosystem.config.cjs   (run from the project root)
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require('node:path');

module.exports = {
  apps: [{
    name: 'sagar-kunj-api',
    cwd: path.resolve(__dirname, '../server'),
    script: 'dist/server.js',
    // One process: rate limits are counted in memory. Use a shared store before adding more.
    instances: 1,
    exec_mode: 'fork',
    wait_ready: true,
    listen_timeout: 20000,
    kill_timeout: 11000,
    max_memory_restart: '400M',
    env: { NODE_ENV: 'production' },
  }],
};
