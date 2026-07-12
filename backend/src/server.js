require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

// Normalise env var names — support both naming conventions
const e = process.env;
if (!e.GEMINI_API_KEY && e.GEMINI_KEY) e.GEMINI_API_KEY = e.GEMINI_KEY;
if (!e.SUPABASE_SERVICE_KEY && e.SUPABASE_ANON_KEY) e.SUPABASE_SERVICE_KEY = e.SUPABASE_ANON_KEY;

// JWT_SECRET sanity check — hard fail in production, loud warning in dev
if (!e.JWT_SECRET || e.JWT_SECRET.length < 32) {
  const msg = 'JWT_SECRET is missing or shorter than 32 characters.';
  if (e.NODE_ENV === 'production') { console.error(`FATAL: ${msg}`); process.exit(1); }
  console.warn(`⚠️  ${msg} Set a long random secret in backend/.env before deploying.`);
}

const app = require('./app');

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`\n🚀  AI Study Coach API`);
  console.log(`   http://localhost:${PORT}\n`);
});

// Graceful shutdown — ensures port is freed when nodemon restarts or terminal closes
process.on('SIGTERM', () => server.close(() => process.exit(0)));
process.on('SIGINT',  () => server.close(() => process.exit(0)));
