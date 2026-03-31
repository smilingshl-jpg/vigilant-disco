// questionChain.js — Question generation chain
// Step 1: conceptService.getByDocument(documentId) → fetch concepts
// Step 2: adaptiveService.getNextParams(userId, concept) → get difficulty + tacType
// Step 3: aiService.callAI(questionGeneration.txt, params) → generate question
// Step 4: questionService.save(question) → persist to DB
// Export: runQuestionChain(userId, documentId) => Question
