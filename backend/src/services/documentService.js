const supabase = require('../config/supabase');
const aiService = require('./aiService');

const { createCanvas } = require('canvas');
const Tesseract = require('tesseract.js');

// NodeCanvasFactory — lets pdfjs render pages to canvas buffers
class NodeCanvasFactory {
  create(width, height) {
    const canvas = createCanvas(width, height);
    return { canvas, context: canvas.getContext('2d') };
  }
  reset(canvasAndCtx, width, height) {
    canvasAndCtx.canvas.width = width;
    canvasAndCtx.canvas.height = height;
  }
  destroy(canvasAndCtx) {
    canvasAndCtx.canvas.width = 0;
    canvasAndCtx.canvas.height = 0;
  }
}

// ── PROCESS UPLOADED FILE ─────────────────────────────────────────────────────
// Steps:
//   1. Create document record (status = pending)
//   2. Extract text from buffer (PDF → pdfParse, image → GPT-4o vision, txt → direct)
//   3. Update record with text (status = processing)
//   4. Run concept extraction via GPT-4o-mini
//   5. Save concepts to DB (status = done)
async function processUpload(buffer, originalName, mimeType, userId) {
  // 1. Create initial record
  const { data: doc, error: insertErr } = await supabase
    .from('documents')
    .insert({ user_id: userId, file_name: originalName, file_type: mimeType, status: 'pending' })
    .select()
    .single();

  if (insertErr) throw insertErr;

  try {
    // 2. Extract text
    let text = '';

    if (mimeType === 'application/pdf') {
      const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const loadingTask = getDocument({
        data: new Uint8Array(buffer),
        useSystemFonts: true,
        disableWorker: true,
      });
      const pdf = await loadingTask.promise;
      const pageTexts = [];

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);

        // Try text layer first (fast, no OCR needed)
        const content = await page.getTextContent();
        const layerText = content.items.map(item => item.str).join(' ').trim();

        if (layerText.length >= 30) {
          pageTexts.push(layerText);
        } else {
          // Scanned page — render to image and OCR locally
          const viewport = page.getViewport({ scale: 2.0 });
          const canvasFactory = new NodeCanvasFactory();
          const { canvas, context } = canvasFactory.create(viewport.width, viewport.height);
          await page.render({ canvasContext: context, viewport, canvasFactory }).promise;
          const imgBuffer = canvas.toBuffer('image/png');
          const { data: { text: ocrText } } = await Tesseract.recognize(imgBuffer, 'eng');
          pageTexts.push(ocrText.trim());
        }
      }

      text = pageTexts.join('\n').trim();
    } else if (mimeType === 'text/plain' || mimeType === 'text/markdown') {
      text = buffer.toString('utf-8');
    } else if (mimeType === 'text/csv' || mimeType === 'text/tab-separated-values') {
      text = buffer.toString('utf-8').slice(0, 20000);
    } else if (mimeType.startsWith('image/')) {
      text = await aiService.extractTextFromImage(buffer, mimeType); // tesseract — no API
    } else if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const mammoth = require('mammoth');
      const result = await mammoth.extractRawText({ buffer });
      text = result.value;
    } else if (
      mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      mimeType === 'application/vnd.ms-excel'
    ) {
      const XLSX = require('xlsx');
      const wb = XLSX.read(buffer);
      text = wb.SheetNames.map(n => XLSX.utils.sheet_to_csv(wb.Sheets[n])).join('\n\n').slice(0, 20000);
    } else {
      throw new Error(`Unsupported file type: ${mimeType}`);
    }

    if (!text || text.trim().length < 50) {
      throw new Error('Could not extract enough text from this file. Try a clearer PDF or image.');
    }

    // 3. Update with extracted text
    await supabase
      .from('documents')
      .update({ text_content: text, status: 'processing' })
      .eq('id', doc.id);

    // 4. Extract concepts via AI
    const concepts = await aiService.extractConcepts(text);

    if (concepts.length === 0) {
      throw new Error('No concepts could be extracted. Make sure the document contains study material.');
    }

    // 5. Save concepts to DB
    const conceptRows = concepts.map((c) => ({
      document_id: doc.id,
      user_id: userId,
      name: c.name,
      difficulty: Math.max(1, Math.min(5, c.difficulty || 2)),
    }));

    await supabase.from('concepts').insert(conceptRows);

    // Mark done
    await supabase
      .from('documents')
      .update({ status: 'done' })
      .eq('id', doc.id);

    return { ...doc, status: 'done', concepts };
  } catch (err) {
    await supabase
      .from('documents')
      .update({ status: 'error', error_message: err.message })
      .eq('id', doc.id);
    throw err;
  }
}

async function getAll(userId) {
  const { data, error } = await supabase
    .from('documents')
    .select('id, file_name, file_type, status, error_message, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

async function getStatus(documentId, userId) {
  const { data: doc, error } = await supabase
    .from('documents')
    .select('id, status, error_message')
    .eq('id', documentId)
    .eq('user_id', userId)
    .single();

  if (error || !doc) throw Object.assign(new Error('Document not found'), { status: 404 });

  const { data: concepts } = await supabase
    .from('concepts')
    .select('name')
    .eq('document_id', documentId);

  return { ...doc, concepts: (concepts || []).map((c) => c.name) };
}

async function remove(documentId, userId) {
  const { error } = await supabase
    .from('documents')
    .delete()
    .eq('id', documentId)
    .eq('user_id', userId);

  if (error) throw error;
}

async function updateSubject(documentId, userId, subject) {
  const { data, error } = await supabase
    .from('documents')
    .update({ subject })
    .eq('id', documentId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

module.exports = { processUpload, getAll, getStatus, remove, updateSubject };
