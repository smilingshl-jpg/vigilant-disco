// page.tsx — Document upload page (route: /upload)
// Protected route.
// Shows: FileUpload drag-and-drop + DocumentList with processing status.
// After upload: polls /api/documents/:id/status until 'done'.
// On completion: shows extracted concepts and links to start quiz.
