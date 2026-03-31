require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

// Normalise env var names — support both naming conventions
const e = process.env;
if (!e.GEMINI_API_KEY && e.GEMINI_KEY) e.GEMINI_API_KEY = e.GEMINI_KEY;
if (!e.SUPABASE_SERVICE_KEY && e.SUPABASE_ANON_KEY) e.SUPABASE_SERVICE_KEY = e.SUPABASE_ANON_KEY;

const app = require('./app');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`\n🚀  AI Study Coach API`);
  console.log(`   http://localhost:${PORT}\n`);
});
