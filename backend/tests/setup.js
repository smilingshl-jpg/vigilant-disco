// Load env from the repo root — the server does the same (root .env, not backend/.env)
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
