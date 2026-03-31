// ProcessingStatus.tsx — Document analysis progress tracker
// Props: documentId: string
// Polls GET /api/documents/:id/status every 2 seconds.
// Steps displayed: Uploading → Extracting text → Analysing concepts → Done
// Shows animated step indicators. On 'done': renders extracted concepts list.
