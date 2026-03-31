// FileUpload.tsx — Drag-and-drop uploader (TypeScript / Next.js version)
// Props: onUpload: (file: File) => Promise<void>
// Accepts: .pdf, .png, .jpg, .txt, .docx (max 20MB)
// States: idle → dragging → uploading (progress bar) → success | error
// Uses the HTML5 File API + POST /api/documents/upload
