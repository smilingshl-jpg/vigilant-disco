# AI System

## Pipeline

### Document Analysis Pipeline
1. User uploads file (PDF/DOCX/TXT)
2. documentService.extractText() parses raw text
3. conceptExtraction.txt prompt sent to AI
4. AI returns JSON array of concepts
5. Concepts saved to DB, document status → 'done'

### Question Generation Pipeline
1. User selects concept + requests question
2. adaptiveService selects difficulty + TAC type
3. questionGeneration.txt prompt sent to AI
4. AI returns structured question
5. Question saved to DB

### Grading Pipeline
1. Student submits answer
2. answerEvaluation.txt prompt sent to AI with question + answer
3. AI returns { score, feedback, hint }
4. Attempt saved, performance aggregates updated
