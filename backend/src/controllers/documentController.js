const multer = require('multer');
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

const upload = multer({
  storage: multer.memoryStorage(),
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
      const result = await documentService.processUpload(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype,
        req.user.id
      );
      res.status(201).json({ document: result });
    } catch (e) { next(e); }
  });
}

async function list(req, res, next) {
  try {
    const docs = await documentService.getAll(req.user.id);
    res.json({ documents: docs });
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

module.exports = { uploadDoc, list, status, remove, updateSubject };
