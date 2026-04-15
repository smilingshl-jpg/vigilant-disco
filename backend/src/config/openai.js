// Gemini client with multi-key rotation
// Reads GEMINI_API_KEY, GEMINI_API_KEY_2, GEMINI_API_KEY_3 from .env
const { GoogleGenerativeAI } = require('@google/generative-ai');

const rawKeys = [
  process.env.GEMINI_API_KEY,
  process.env.GEMINI_API_KEY_2,
  process.env.GEMINI_API_KEY_3,
  process.env.GEMINI_API_KEY_4,
  process.env.GEMINI_API_KEY_5,
  process.env.GEMINI_API_KEY_6,
].filter(Boolean);

if (rawKeys.length === 0) {
  console.error('[AI] No GEMINI_API_KEY found in environment');
}

const clients = rawKeys.map((k) => new GoogleGenerativeAI(k));
let currentIndex = clients.length > 0 ? Math.floor(Math.random() * clients.length) : 0;

const keyManager = {
  get current() { return clients[currentIndex]; },
  rotate() {
    if (clients.length <= 1) return false; // nothing to rotate to
    currentIndex = (currentIndex + 1) % clients.length;
    console.warn(`[AI] Rotated to key index ${currentIndex}`);
    return true;
  },
  reset() { currentIndex = 0; },
};

// Legacy single-client export for compatibility
const genAI = new Proxy({}, {
  get(_, prop) { return keyManager.current[prop].bind(keyManager.current); },
});

module.exports = { genAI, keyManager };
