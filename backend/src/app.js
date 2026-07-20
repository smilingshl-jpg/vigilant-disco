const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const authRoutes = require('./routes/authRoutes');
const documentRoutes = require('./routes/documentRoutes');
const questionRoutes = require('./routes/questionRoutes');
const performanceRoutes = require('./routes/performanceRoutes');
const aiRoutes = require('./routes/aiRoutes');
const ticketRoutes = require('./routes/ticketRoutes');
const testRoutes = require('./routes/testRoutes');
const adminRoutes = require('./routes/adminRoutes');
const errorMiddleware = require('./middleware/errorMiddleware');
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');

const app = express();

// Global per-user AI cap — safety backstop across all AI + question endpoints (R2)
const globalAiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  keyGenerator: (req) => req.user?.id || ipKeyGenerator(req),
  message: { error: 'AI request limit reached for this minute — please wait.' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === 'GET', // GET calls never hit Gemini
});

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // frontend served from a different origin
}));

// Set CORS_ORIGIN (comma-separated) in production; unset = allow any origin (dev)
app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true,
  credentials: true,
}));

// 2mb: file uploads are multipart (multer) — JSON bodies never need to be big (S1)
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Request log — one line per request with latency (Issue #18)
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`);
  });
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/questions', globalAiLimiter, questionRoutes);
app.use('/api/performance', performanceRoutes);
app.use('/api/ai', globalAiLimiter, aiRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/tests', testRoutes);
app.use('/api/admin', adminRoutes);

// Health with DB connectivity (Issue #18)
app.get('/api/health', async (_req, res) => {
  let db = 'ok';
  try {
    const supabase = require('./config/supabase');
    const { error } = await supabase.from('users').select('id').limit(1);
    if (error) db = 'error';
  } catch { db = 'error'; }
  res.status(db === 'ok' ? 200 : 503).json({ status: db === 'ok' ? 'ok' : 'degraded', db, uptime: Math.round(process.uptime()) });
});

app.use(errorMiddleware);

module.exports = app;
