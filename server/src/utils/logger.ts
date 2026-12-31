type Fields = Record<string, unknown>;
const write = (level: 'info' | 'warn' | 'error', message: string, fields?: Fields) => {
  if (process.env.NODE_ENV === 'test') return;
  console[level](JSON.stringify({ time: new Date().toISOString(), level, message, ...fields }));
};
export const log = {
  info: (m: string, f?: Fields) => write('info', m, f),
  warn: (m: string, f?: Fields) => write('warn', m, f),
  error: (m: string, f?: Fields) => write('error', m, f),
  /** Security events: sign-ins, refusals, deletions. Never pass passwords, tokens or enquiry contents. */
  security: (event: string, f?: Fields) => write('warn', `security:${event}`, f),
};
