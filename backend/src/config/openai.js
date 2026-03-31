// Gemini client — filename kept for import compatibility
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Vision key is optional — falls back to main key if not set
const visionAI = new GoogleGenerativeAI(
  process.env.GEMINI_VISION_KEY || process.env.GEMINI_API_KEY
);

module.exports = { genAI, visionAI };
