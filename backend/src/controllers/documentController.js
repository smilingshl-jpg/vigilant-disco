const multer = require('multer');
const fs = require('fs/promises');
const os = require('os');
const documentService = require('../services/documentService');

const ALLOWED_TYPES = [
  'application/pdf',
  'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/bmp',
  'text/plain', 'text/markdown', 'text/csv', 'text/tab-separated-values',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // DOCX
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',         // XLSX
  'application/vnd.ms-excel',                                                    // XLS
  'application/vnd.openxmlformats-officedocument.presentationml.presentation', // PPTX
];

// Disk storage: slow concurrent uploads buffer to tmp files, not Node heap.
// Only one buffer per request exists in memory, briefly, during processing.
const upload = multer({
  storage: multer.diskStorage({ destination: os.tmpdir() }),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Supported: PDF, DOCX, XLSX, PPTX, PNG, JPG, WEBP, GIF, BMP, TXT, CSV'));
  },
}).single('file');

async function uploadDoc(req, res, next) {
  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'No file provided' });

    try {
      const buffer = await fs.readFile(req.file.path);
      const result = await documentService.processUpload(
        buffer,
        req.file.originalname,
        req.file.mimetype,
        req.user.id
      );
      res.status(201).json({ document: result });
    } catch (e) { next(e); }
    finally { fs.unlink(req.file.path).catch(() => {}); }
  });
}

async function list(req, res, next) {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 100, 1), 200);
    const offset = Math.max(parseInt(req.query.offset) || 0, 0);
    const docs = await documentService.getAll(req.user.id, limit, offset);
    res.json({ documents: docs, limit, offset });
  } catch (err) { next(err); }
}

// V3 #1 — semantic search over the user's notes (empty until 009_rag.sql runs)
async function search(req, res, next) {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return res.status(400).json({ error: 'q query parameter is required' });
    const ragService = require('../services/ragService');
    const results = await ragService.search(req.user.id, q, Math.min(parseInt(req.query.k) || 3, 10));
    res.json({ results });
  } catch (err) { next(err); }
}

async function status(req, res, next) {
  try {
    const data = await documentService.getStatus(req.params.id, req.user.id);
    res.json(data);
  } catch (err) { next(err); }
}

async function remove(req, res, next) {
  try {
    await documentService.remove(req.params.id, req.user.id);
    res.json({ success: true });
  } catch (err) { next(err); }
}

async function updateSubject(req, res, next) {
  try {
    const result = await documentService.updateSubject(req.params.id, req.user.id, req.body.subject ?? null);
    res.json({ document: result });
  } catch (err) { next(err); }
}

async function getSignedUrl(req, res, next) {
  try {
    const supabase = require('../config/supabase');
    const { supabaseAdmin } = require('../config/supabase');
    const { data: doc, error } = await supabase
      .from('documents')
      .select('storage_path, file_name')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .single();
    if (error || !doc) return res.status(404).json({ error: 'Document not found' });
    if (!doc.storage_path) return res.json({ url: null, reason: 'no_file', message: 'Original file was not saved. Text content is available.' });
    const { data, error: urlErr } = await supabaseAdmin.storage
      .from('documents')
      .createSignedUrl(doc.storage_path, 3600);
    if (urlErr) return res.status(500).json({ error: 'Could not generate URL' });
    res.json({ url: data.signedUrl });
  } catch (err) { next(err); }
}

async function getContent(req, res, next) {
  try {
    const supabase = require('../config/supabase');
    const { data, error } = await supabase
      .from('documents')
      .select('id, file_name, subject, text_content, created_at')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .single();
    if (error || !data) return res.status(404).json({ error: 'Document not found' });
    res.json({ document: data });
  } catch (err) { next(err); }
}

module.exports = { uploadDoc, list, status, remove, updateSubject, getContent, getSignedUrl, search };
