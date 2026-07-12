const supabase = require('../config/supabase');
const { supabaseAdmin } = require('../config/supabase');
const aiService = require('./aiService');
const ragService = require('./ragService');

// Steps:
//   1. Create document record (status = pending)
//   2. Extract text from buffer (PDF → pdfParse, image → GPT-4o vision, txt → direct)
//   3. Update record with text (status = processing)
//   4. Run concept extraction via GPT-4o-mini
//   5. Save concepts to DB (status = done)
function getShortType(mimeType) {
  const map = {
    'application/pdf': 'pdf',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
    'application/vnd.ms-excel': 'xls',
    'text/plain': 'txt',
    'text/markdown': 'md',
    'text/csv': 'csv',
    'text/tab-separated-values': 'tsv',
  };
  if (map[mimeType]) return map[mimeType];
  if (mimeType.startsWith('image/')) return mimeType.split('/')[1] || 'img';
  return 'file';
}

async function processUpload(buffer, originalName, mimeType, userId) {
  // 1. Create initial record
  const shortType = getShortType(mimeType);
  const { data: doc, error: insertErr } = await supabase
    .from('documents')
    .insert({ user_id: userId, file_name: originalName, file_type: shortType, status: 'pending' })
    .select()
    .single();

  if (insertErr) throw insertErr;

  try {
    // 2. Extract text
    let text = '';

    if (mimeType === 'application/pdf') {
      const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const pdf = await getDocument({
        data: new Uint8Array(buffer),
        useSystemFonts: true,
        disableWorker: true,
      }).promise;
      const pageTexts = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const layerText = content.items.map(item => item.str).join(' ').trim();
        if (layerText.length >= 30) pageTexts.push(layerText);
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
    } else if (mimeType === 'application/vnd.openxmlformats-officedocument.presentationml.presentation') {
      const { OfficeParser } = require('officeparser');
      const os = require('os');
      const fs = require('fs');
      const path = require('path');
      const tmpPath = path.join(os.tmpdir(), `upload_${Date.now()}.pptx`);
      try {
        fs.writeFileSync(tmpPath, buffer);
        const ast = await OfficeParser.parseOffice(tmpPath);
        text = ast.toText();
      } finally {
        try { fs.unlinkSync(tmpPath); } catch (_) {}
      }
    } else {
      throw new Error(`Unsupported file type: ${mimeType}`);
    }

    if (!text || text.trim().length < 50) {
      throw new Error(`Could not extract enough text from this file (${text?.length || 0} chars). Try a clearer PDF or image.`);
    }

    console.log(`[DocumentService] Extracted ${text.length} chars. Preview: ${text.slice(0, 100)}...`);

    // 3. Update with extracted text
    await supabase
      .from('documents')
      .update({ text_content: text, status: 'processing' })
      .eq('id', doc.id);

    // 4. Extract concepts via AI
    const concepts = await aiService.extractConcepts(text);
    console.log(`[DocumentService] Extracted ${concepts?.length || 0} concepts.`);

    if (!concepts || concepts.length === 0) {
      throw new Error('No concepts could be extracted. Make sure the document contains study material.');
    }

    // 5. Save concepts to DB
    const conceptRows = concepts.map((c) => ({
      document_id: doc.id,
      user_id: userId,
      name: c.name,
      difficulty: Math.max(1, Math.min(5, c.difficulty || 2)),
    }));

    const { data: savedConcepts } = await supabase
      .from('concepts')
      .insert(conceptRows)
      .select('id, name');

    // 6. Extract questions explicitly written in the material
    const conceptNameList = (savedConcepts || conceptRows).map((c) => c.name);
    let extractedCount = 0;
    try {
      // Small delay to spread API calls across key rotation window
      await new Promise(r => setTimeout(r, 300));
      const extractedQs = await aiService.extractQuestions(text, conceptNameList);
      if (extractedQs.length > 0) {
        // Build concept name → id map for foreign key
        const conceptIdMap = {};
        (savedConcepts || []).forEach((c) => { conceptIdMap[c.name] = c.id; });

        const qRows = extractedQs.map((q) => ({
          user_id: userId,
          concept_id: conceptIdMap[q.concept] || null,
          concept_name: q.concept,
          question_text: q.text,
          answer: q.answer || '',
          explanation: q.explanation || '',
          hint: q.hint || '',
          difficulty: Math.max(1, Math.min(5, q.difficulty || 2)),
          tac_type: ['K','A','T','C'].includes(q.tac_type) ? q.tac_type : 'K',
          question_type: ['short_answer','mcq','written','multi_step'].includes(q.question_type) ? q.question_type : 'short_answer',
          source: 'extracted',
        }));

        await supabase.from('questions').insert(qRows);
        extractedCount = qRows.length;
        console.log(`[DocumentService] Extracted ${extractedCount} questions from notes.`);
      }
    } catch (err) {
      // Non-fatal — extraction failure shouldn't block the upload
      console.warn('[DocumentService] Question extraction failed (non-fatal):', err.message);
    }

    // Upload original file to Supabase Storage (non-fatal if it fails)
    try {
      const storagePath = `${userId}/${doc.id}/${originalName}`;
      console.log(`[DocumentService] Attempting to upload to storage: ${storagePath}`);
      const { error: storageErr, data: uploadData } = await supabaseAdmin.storage
        .from('documents')
        .upload(storagePath, buffer, { contentType: mimeType, upsert: false });
      if (!storageErr) {
        await supabase.from('documents').update({ storage_path: storagePath }).eq('id', doc.id);
        console.log(`[DocumentService] ✓ File uploaded to storage: ${storagePath}`);
      } else {
        console.warn(`[DocumentService] ✗ Storage upload failed:`, {
          message: storageErr.message,
          status: storageErr.status,
          statusCode: storageErr.statusCode,
        });
      }
    } catch (storageEx) {
      console.warn(`[DocumentService] ✗ Storage upload error:`, {
        message: storageEx.message,
        stack: storageEx.stack,
      });
    }

    // Embed chunks for RAG (V3 #1) — fire-and-forget, never blocks the upload
    ragService.indexDocument(doc.id, userId, text).catch(() => {});

    // Mark done
    await supabase
      .from('documents')
      .update({ status: 'done' })
      .eq('id', doc.id);

    return { ...doc, status: 'done', concepts, extractedQuestions: extractedCount };
  } catch (err) {
    await supabase
      .from('documents')
      .update({ status: 'error', error_message: err.message })
      .eq('id', doc.id);
    throw err;
  }
}

async function getAll(userId, limit = 100, offset = 0) {
  const { data, error } = await supabase
    .from('documents')
    .select('id, file_name, file_type, status, error_message, subject, created_at, text_content, storage_path')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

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
