# File Processing System

## Supported File Types

| Type | Handler |
|---|---|
| `.pdf` | pdf-parse (text extraction) |
| `.png` / `.jpg` | Tesseract.js (OCR) or OpenAI Vision API |
| `.txt` | Direct string read |
| `.docx` | mammoth.js (Word doc extraction) |

---

## Full Pipeline

```
1. User selects file in FileUpload component
        ↓
2. POST /api/documents/upload (multipart/form-data)
        ↓
3. documentController receives file
        ↓
4. documentService.save() — store file, create DB record (status: 'pending')
        ↓
5. analysisChain.runAnalysisChain(documentId, filePath) triggered (async)
        ↓
6. documentService.extractText(filePath)
   ├─ PDF   → pdf-parse
   ├─ Image → Tesseract OCR or OpenAI Vision
   └─ TXT   → fs.readFile
        ↓
7. Text cleaning
   (remove headers/footers, fix encoding, strip noise)
        ↓
8. AI concept extraction
   (conceptExtraction.txt prompt → OpenAI → JSON array of concepts)
        ↓
9. conceptService.bulkCreate(documentId, concepts)
        ↓
10. Document.updateStatus(documentId, 'done')
        ↓
11. Frontend polls /api/documents/:id/status → shows 'done'
```

---

## Text Cleaning Rules

- Remove repeated whitespace and line breaks
- Strip page numbers and headers (e.g. "Page 1 of 12")
- Normalise special characters (smart quotes, en-dashes)
- Truncate to max 8,000 tokens before sending to AI (chunking for large docs)

---

## Chunking Strategy (large documents)

If document text > 8,000 tokens:
1. Split into chunks of 4,000 tokens with 200-token overlap
2. Run concept extraction on each chunk
3. Deduplicate extracted concepts
4. Merge into single concept list for the document

---

## Error Handling

| Error | Response |
|---|---|
| Unsupported file type | 400 with message |
| File too large (> 20MB) | 413 with message |
| OCR fails | Retry with OpenAI Vision fallback |
| AI extraction fails | Mark document status as 'error', notify user |
| Text too short (< 100 chars) | Prompt user to re-upload a clearer document |

---

## Libraries

```
npm install pdf-parse tesseract.js mammoth multer
```

| Library | Purpose |
|---|---|
| multer | Express file upload middleware |
| pdf-parse | PDF text extraction |
| tesseract.js | Browser/server OCR for images |
| mammoth | Word (.docx) to plain text |
