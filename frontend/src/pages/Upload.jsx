import React, { useState, useEffect, useRef } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { uploadService } from '../services/uploadService';

const STATUS_ICON  = { pending: 'schedule', processing: 'autorenew', done: 'check_circle', error: 'error' };
const STATUS_COLOR = { pending: '#c7c4d7', processing: '#c0c1ff', done: '#34d399', error: '#f87171' };

export default function Upload() {
  const [docs, setDocs]         = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress]   = useState(0);
  const [drag, setDrag]           = useState(false);
  const [error, setError]         = useState('');
  const fileRef = useRef();

  useEffect(() => {
    uploadService.list().then((d) => setDocs(d.documents || [])).catch(console.error);
  }, []);

  async function handleFiles(files) {
    const file = files[0];
    if (!file) return;
    setError('');
    setUploading(true);
    setProgress(0);
    try {
      const { document: doc } = await uploadService.upload(file, setProgress);
      setDocs((prev) => [doc, ...prev]);
      pollStatus(doc.id);
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed.');
    } finally {
      setUploading(false);
      setProgress(0);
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
        <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
          {/* Header */}
          <div>
            <p className="sidebar-label mb-1">Upload</p>
            <h2 className="font-display text-3xl text-text-main italic">Study material</h2>
            <p className="text-text-muted text-sm font-body mt-1">
              PDF, images, or plain text — AI extracts concepts automatically.
            </p>
          </div>

          {/* Drop zone */}
          <div
            onClick={() => !uploading && fileRef.current.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); handleFiles(e.dataTransfer.files); }}
            className="rounded-2xl p-12 text-center cursor-pointer transition-all duration-200"
            style={{
              background: drag
                ? 'rgba(192,193,255,0.07)'
                : 'rgba(19,27,46,0.6)',
              border: drag
                ? '2px dashed rgba(192,193,255,0.5)'
                : '2px dashed rgba(255,255,255,0.08)',
            }}
          >
            <input
              ref={fileRef} type="file" className="hidden"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.txt"
              onChange={(e) => handleFiles(e.target.files)}
            />

            {uploading ? (
              <div className="space-y-4">
                <span
                  className="material-symbols-outlined text-primary block animate-spin"
                  style={{ fontSize: 40, fontVariationSettings: "'FILL' 0, 'wght' 200" }}
                >
                  progress_activity
                </span>
                <p className="text-text-muted text-sm font-body">Processing… {progress}%</p>
                <div className="h-0.5 bg-surface-top rounded-full overflow-hidden max-w-xs mx-auto">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${progress}%`, background: 'linear-gradient(90deg,#8083ff,#c0c1ff)' }}
                  />
                </div>
              </div>
            ) : (
              <>
                <span
                  className="material-symbols-outlined block mb-4 transition-colors"
                  style={{
                    fontSize: 44,
                    color: drag ? '#c0c1ff' : 'rgba(255,255,255,0.2)',
                    fontVariationSettings: "'FILL' 0, 'wght' 200",
                  }}
                >
                  upload_file
                </span>
                <p className="text-text-main text-sm font-body font-medium mb-1">
                  {drag ? 'Drop to upload' : 'Drop a file or click to browse'}
                </p>
                <p className="text-text-muted/50 text-xs font-body">PDF · PNG · JPG · WEBP · TXT · Max 20MB</p>
              </>
            )}
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 text-red-400 text-sm font-body bg-red-400/8 px-4 py-3 rounded-xl">
              <span className="material-symbols-outlined text-base leading-none">error</span>
              {error}
            </div>
          )}

          {/* Document list */}
          {docs.length > 0 && (
            <div>
              <p className="sidebar-label mb-3">Your documents</p>
              <div className="space-y-2">
                {docs.map((doc) => {
                  const color = STATUS_COLOR[doc.status] || '#c7c4d7';
                  const icon  = STATUS_ICON[doc.status]  || 'description';
                  return (
                    <div
                      key={doc.id}
                      className="rounded-2xl px-5 py-4 flex items-center justify-between gap-4"
                      style={{
                        background: 'rgba(19,27,46,0.7)',
                        border: '1px solid rgba(255,255,255,0.05)',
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
                              {doc.status === 'pending' ? 'Queued'
                               : doc.status === 'processing' ? 'Analysing…'
                               : doc.status === 'done' ? 'Ready'
                               : 'Failed'}
                            </span>
                            {doc.concepts?.length > 0 && (
                              <span className="text-text-muted/50 text-xs">· {doc.concepts.length} concepts</span>
                            )}
                          </div>
                          {doc.error_message && (
                            <p className="text-red-400 text-xs mt-1">{doc.error_message}</p>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => handleDelete(doc.id)}
                        className="shrink-0 text-text-muted/40 hover:text-red-400 transition-colors"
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
          {docs.length === 0 && !uploading && (
            <div className="text-center py-4">
              <p className="text-text-muted/40 text-xs font-body">No documents yet</p>
            </div>
          )}
        </div>
      }
    />
  );
}
