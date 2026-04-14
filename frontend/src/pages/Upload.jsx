import React, { useState, useEffect, useRef } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import PageTransition from '../components/layout/PageTransition';
import { uploadService } from '../services/uploadService';

const STATUS_ICON  = { pending: 'schedule', processing: 'autorenew', done: 'check_circle', error: 'error' };
const STATUS_COLOR = {
  pending:    'var(--text-muted)',
  processing: 'var(--primary)',
  done:       '#34d399',
  error:      '#f87171',
};

export default function Upload() {
  const [docs, setDocs]   = useState([]);
  const [queue, setQueue] = useState([]);
  const [drag, setDrag]   = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef();

  useEffect(() => {
    uploadService.list().then((d) => setDocs(d.documents || [])).catch(console.error);
  }, []);

  const isUploading = queue.some((q) => q.status === 'uploading' || q.status === 'pending');

  async function handleFiles(files) {
    const fileList = Array.from(files);
    if (!fileList.length) return;
    setError('');
    const initial = fileList.map((f) => ({ name: f.name, status: 'pending' }));
    setQueue(initial);

    for (let i = 0; i < fileList.length; i++) {
      setQueue((prev) => prev.map((q, idx) => idx === i ? { ...q, status: 'uploading' } : q));
      try {
        const { document: doc } = await uploadService.upload(fileList[i], () => {});
        setDocs((prev) => [doc, ...prev]);
        pollStatus(doc.id);
        setQueue((prev) => prev.map((q, idx) => idx === i ? { ...q, status: 'done' } : q));
      } catch (err) {
        setQueue((prev) => prev.map((q, idx) => idx === i ? { ...q, status: 'error' } : q));
        setError(err.response?.data?.error || `Failed: ${fileList[i].name}`);
      }
      if (i < fileList.length - 1) await new Promise((r) => setTimeout(r, 1500));
    }
  }

  async function pollStatus(docId) {
    const interval = setInterval(async () => {
      try {
        const data = await uploadService.status(docId);
        setDocs((prev) => prev.map((d) => (d.id === docId ? { ...d, ...data } : d)));
        if (data.status === 'done' || data.status === 'error') clearInterval(interval);
      } catch { clearInterval(interval); }
    }, 2500);
  }

  async function handleDelete(id) {
    await uploadService.remove(id);
    setDocs((prev) => prev.filter((d) => d.id !== id));
  }

  return (
    <DashboardLayout
      center={
        <PageTransition>
          <div className="max-w-2xl mx-auto space-y-6 px-2 py-2">
            {/* Header */}
            <div style={{ animation: 'fade-up 0.35s cubic-bezier(0.16,1,0.3,1) both' }}>
              <p className="sidebar-label mb-1">Upload</p>
              <h2 className="font-display text-3xl text-text-main italic">Study material</h2>
              <p className="text-text-muted text-sm font-body mt-1">
                PDF, images, or plain text — AI extracts concepts automatically.
              </p>
            </div>

            {/* Drop zone */}
            <div
              onClick={() => !isUploading && fileRef.current.click()}
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); handleFiles(e.dataTransfer.files); }}
              className="rounded-2xl p-12 text-center cursor-pointer transition-all duration-200"
              style={{
                animation: 'fade-up 0.35s cubic-bezier(0.16,1,0.3,1) 0.05s both',
                background: drag ? 'rgba(99,102,241,0.07)' : 'var(--surface)',
                border: drag ? '2px dashed rgba(99,102,241,0.45)' : '2px dashed rgba(255,255,255,0.08)',
              }}
            >
              <input
                ref={fileRef} type="file" multiple className="hidden"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.docx,.xlsx,.csv,.pptx"
                onChange={(e) => handleFiles(e.target.files)}
              />

              {isUploading ? (
                <div className="space-y-3">
                  <span
                    className="material-symbols-outlined text-primary block animate-spin"
                    style={{ fontSize: 40, fontVariationSettings: "'FILL' 0, 'wght' 200" }}
                  >
                    progress_activity
                  </span>
                  <p className="text-text-muted text-sm font-body">
                    Uploading {queue.filter((q) => q.status === 'done').length} of {queue.length}…
                  </p>
                  <div className="flex flex-col gap-1.5 text-left max-w-xs mx-auto mt-2">
                    {queue.map((q, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs font-body">
                        {q.status === 'done'      && <span className="material-symbols-outlined text-sm text-green-400">check_circle</span>}
                        {q.status === 'uploading' && <span className="material-symbols-outlined text-sm text-primary animate-spin">progress_activity</span>}
                        {q.status === 'pending'   && <span className="material-symbols-outlined text-sm text-text-muted/30">schedule</span>}
                        {q.status === 'error'     && <span className="material-symbols-outlined text-sm text-red-400">error</span>}
                        <span className={`truncate ${q.status === 'done' ? 'text-text-muted/50' : 'text-text-main'}`}>{q.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <span
                    className="material-symbols-outlined block mb-4 transition-colors"
                    style={{
                      fontSize: 44,
                      color: drag ? 'var(--primary)' : 'var(--text-muted)',
                      fontVariationSettings: "'FILL' 0, 'wght' 200",
                      animation: drag ? 'none' : 'float 3s ease-in-out infinite',
                    }}
                  >
                    upload_file
                  </span>
                  <p className="text-text-main text-sm font-body font-medium mb-1">
                    {drag ? 'Drop files to upload' : 'Drop files or click to browse'}
                  </p>
                  <p className="text-text-muted/50 text-xs font-body">PDF · DOCX · XLSX · PPTX · PNG · JPG · TXT · Max 50MB each</p>
                </>
              )}
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 text-red-400 text-sm font-body bg-red-400/8 px-4 py-3 rounded-xl animate-fade-up">
                <span className="material-symbols-outlined text-base leading-none">error</span>
                {error}
              </div>
            )}

            {/* Document list */}
            {docs.length > 0 && (
              <div style={{ animation: 'fade-up 0.35s cubic-bezier(0.16,1,0.3,1) 0.1s both' }}>
                <p className="sidebar-label mb-3">Your documents</p>
                <div className="space-y-2">
                  {docs.map((doc, i) => {
                    const color = STATUS_COLOR[doc.status] || 'var(--text-muted)';
                    const icon  = STATUS_ICON[doc.status]  || 'description';
                    return (
                      <div
                        key={doc.id}
                        className="panel px-5 py-4 flex items-center justify-between gap-4"
                        style={{
                          opacity: 0,
                          animation: `fade-up 0.35s cubic-bezier(0.16,1,0.3,1) ${i * 50}ms both`,
                        }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="material-symbols-outlined text-lg shrink-0"
                            style={{
                              color,
                              fontVariationSettings: doc.status === 'done'
                                ? "'FILL' 1, 'wght' 400"
                                : "'FILL' 0, 'wght' 300",
                              animation: doc.status === 'processing' ? 'spin 1.5s linear infinite' : 'none',
                            }}
                          >
                            {icon}
                          </span>
                          <div className="min-w-0">
                            <p className="text-text-main text-sm font-body truncate">{doc.file_name}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-xs font-body" style={{ color }}>
                                {doc.status === 'pending'    ? 'Queued'
                                 : doc.status === 'processing' ? 'Analysing…'
                                 : doc.status === 'done'       ? 'Ready'
                                 : 'Failed'}
                              </span>
                              {doc.concepts?.length > 0 && (
                                <span className="text-text-muted/40 text-xs">· {doc.concepts?.length} concepts</span>
                              )}
                            </div>
                            {doc.error_message && (
                              <p className="text-red-400 text-xs mt-1">{doc.error_message}</p>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => handleDelete(doc.id)}
                          className="shrink-0 text-text-muted/30 hover:text-red-400 transition-colors"
                          title="Remove"
                        >
                          <span className="material-symbols-outlined text-base leading-none">delete</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Empty state */}
            {docs.length === 0 && !isUploading && (
              <div className="text-center py-4">
                <p className="text-text-muted/40 text-xs font-body">No documents yet</p>
              </div>
            )}
          </div>
        </PageTransition>
      }
    />
  );
}
