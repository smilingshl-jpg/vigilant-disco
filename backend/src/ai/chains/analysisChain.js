// analysisChain.js — Document analysis chain
// Step 1: documentService.extractText(filePath) → parse raw text
// Step 2: aiService.callAI(conceptExtraction.txt, { document_text }) → extract concepts JSON
// Step 3: conceptService.bulkCreate(documentId, concepts) → save to DB
// Step 4: Document.updateStatus(documentId, 'done') → mark complete
// Export: runAnalysisChain(documentId, filePath) => Concept[]
