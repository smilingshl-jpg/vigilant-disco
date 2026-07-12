import React, { useState, useEffect, useRef } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import PageTransition from '../components/layout/PageTransition';
import { useNavigate } from 'react-router-dom';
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
  const [foundQs, setFoundQs] = useState(0); // V2 #5 — extracted-question count from this batch
  const fileRef = useRef();
  const navigate = useNavigate();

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
        if (doc.extractedQuestions > 0) setFoundQs((n) => n + doc.extractedQuestions);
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
          <div className="max-w-3xl mx-auto space-y-6 px-8 py-8">
            {/* Header */}
            <div style={{ animation: 'fade-up 0.5s cubic-bezier(0.16,1,0.3,1) both' }}>
              <h1 className="font-display text-4xl font-bold tracking-tight text-text-main mb-2">My Files</h1>
              <p className="text-text-muted text-sm font-body">
                Upload your notes, textbooks, or slides. Don's Den extracts concepts and generates personalized questions.
              </p>
            </div>

            {/* Extracted-question banner (V2 #5) */}
            {foundQs > 0 && (
              <div
                className="flex items-center gap-3 px-5 py-3 rounded-xl border border-primary/20 bg-primary/5"
                style={{ animation: 'fade-up 0.35s cubic-bezier(0.16,1,0.3,1) both' }}
              >
                <span className="material-symbols-outlined text-primary text-xl">quiz</span>
                <p className="flex-1 text-sm font-body text-text-main">
                  Found <strong>{foundQs}</strong> practice question{foundQs > 1 ? 's' : ''} in your notes.
                </p>
                <button className="btn-primary py-1.5 px-3 text-xs rounded-full" onClick={() => navigate('/saved')}>
                  Review them
                </button>
                <button className="text-text-muted/50 hover:text-text-main transition-colors" onClick={() => setFoundQs(0)}>
                  <span className="material-symbols-outlined text-base leading-none">close</span>
                </button>
              </div>
            )}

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
                      fontSize: 48,
                      color: drag ? 'var(--primary)' : 'var(--primary)',
                      fontVariationSettings: "'FILL' 1, 'wght' 300",
                      animation: drag ? 'none' : 'float 3s ease-in-out infinite',
                      opacity: drag ? 1 : 0.8,
                    }}
                  >
                    cloud_upload
                  </span>
                  <p className="text-text-main text-base font-body font-medium mb-2">
                    Drop files here, or click to browse
                  </p>
                  <p className="text-text-muted text-xs font-body mb-5">PDF, DOCX, PPTX, XLSX, JPG, PNG · up to 20MB each</p>
                  <button
                    onClick={() => !isUploading && fileRef.current.click()}
                    className="btn-primary flex items-center gap-2 inline-flex"
                  >
                    <span className="material-symbols-outlined text-base">add</span>
                    Choose Files
                  </button>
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
              <div style={{ animation: 'fade-up 0.5s cubic-bezier(0.16,1,0.3,1) 0.1s both' }}>
                <div className="flex items-center justify-between mb-4">
                  <p className="sidebar-label">All Files ({docs.length})</p>
                  <div className="flex gap-2">
                    <button className="btn-outline flex items-center gap-1.5" style={{ padding: '6px 12px', fontSize: '12px' }}>
                      <span className="material-symbols-outlined text-sm">filter_list</span>
                      Subject
                    </button>
                    <button className="btn-outline flex items-center gap-1.5" style={{ padding: '6px 12px', fontSize: '12px' }}>
                      <span className="material-symbols-outlined text-sm">sort</span>
                      Newest
                    </button>
                  </div>
                </div>
                <div className="panel px-0 py-0">
                  {docs.map((doc, idx) => {
                    const color = STATUS_COLOR[doc.status] || 'var(--text-muted)';
                    const icon  = STATUS_ICON[doc.status]  || 'description';
                    let fileIcon = 'description';
                    let fileColor = 'var(--text-muted)';
                    if (doc.file_name?.endsWith('.pdf')) {
                      fileIcon = 'picture_as_pdf';
                      fileColor = '#f87171';
                    } else if (doc.file_name?.endsWith('.docx') || doc.file_name?.endsWith('.txt')) {
                      fileIcon = 'description';
                      fileColor = '#818cf8';
                    } else if (doc.file_name?.endsWith('.xlsx')) {
                      fileIcon = 'table_chart';
                      fileColor = '#34d399';
                    } else if (doc.file_name?.match(/\.(jpg|png|webp|jpeg)$/i)) {
                      fileIcon = 'image';
                      fileColor = '#fbbf24';
                    }
                    return (
                      <div
                        key={doc.id}
                        className="px-5 py-4 flex items-center gap-4 border-t border-card-border first:border-t-0 hover:bg-surface-hi/30 transition-colors"
                      >
                        <span
                          className="material-symbols-outlined text-xl shrink-0"
                          style={{
                            color: fileColor,
                            fontVariationSettings: "'FILL' 1, 'wght' 300",
                          }}
                        >
                          {fileIcon}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-text-main text-sm font-body truncate">{doc.file_name}</p>
                          <div className="flex items-center gap-2 mt-1 text-xs">
                            <span className="text-primary font-medium">{doc.subject || 'Untagged'}</span>
                            <span className="text-text-muted">·</span>
                            <span className="text-text-muted">{doc.file_size_mb || 'N/A'}</span>
                            {doc.concepts?.length > 0 && (
                              <>
                                <span className="text-text-muted">·</span>
                                <span className="text-text-muted">{doc.concepts?.length} concepts</span>
                              </>
                            )}
                          </div>
                          {doc.error_message && (
                            <p className="text-red-400 text-xs mt-1">{doc.error_message}</p>
                          )}
                        </div>
                        {doc.status === 'processing' ? (
                          <div className="w-32 flex-shrink-0">
                            <div className="text-[10px] text-text-muted mb-1 flex justify-between">
                              <span>Processing…</span>
                              <span>{doc.progress_pct || 0}%</span>
                            </div>
                            <div className="h-1 rounded-full bg-surface-top overflow-hidden">
                              <div
                                className="h-full bg-primary rounded-full transition-all duration-300"
                                style={{ width: `${doc.progress_pct || 0}%` }}
                              />
                            </div>
                          </div>
                        ) : doc.status === 'done' ? (
                          <span className="text-xs text-emerald-400 font-medium flex items-center gap-1.5 flex-shrink-0">
                            <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1, 'wght' 300" }}>check_circle</span>
                            Ready
                          </span>
                        ) : doc.status === 'error' ? (
                          <span className="text-xs text-red-400 font-medium">Failed</span>
                        ) : (
                          <span className="text-xs text-text-muted">Queued</span>
                        )}
                        <button
                          onClick={() => handleDelete(doc.id)}
                          className="shrink-0 text-text-muted/50 hover:text-red-400 transition-colors p-1"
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
