import React, { useState, useEffect, useRef } from 'react';
import { uploadService } from '../../services/uploadService';
import ConceptViewer from '../documents/ConceptViewer';
import TutorMe from '../learning/TutorMe';

const PRO_TIPS = [
  'When the lead coefficient is 1, look for factors of the constant term that sum to the middle coefficient.',
  'Space repetition: review material 1, 3, 7 days after learning.',
  'Active recall beats re-reading — test yourself instead.',
  'Explain concepts aloud to find gaps in your understanding.',
  'Connect new ideas to things you already know.',
];

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const diff = Math.floor((now - d) / 60000);
  if (diff < 60) return `${diff}m ago`;
  if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
  return d.toLocaleDateString();
}

function docIcon(type) {
  if (!type) return 'description';
  const t = type.toLowerCase();
  if (t === 'pdf') return 'picture_as_pdf';
  if (['png', 'jpeg', 'jpg', 'webp', 'gif', 'bmp'].includes(t)) return 'image';
  if (t === 'docx') return 'article';
  if (['xlsx', 'xls', 'csv', 'tsv'].includes(t)) return 'table_chart';
  if (t === 'pptx') return 'slideshow';
  return 'description';
}

function docColor(type) {
  if (!type) return '#6b7a99';
  const t = type.toLowerCase();
  if (t === 'pdf') return '#f87171';
  if (['png', 'jpeg', 'jpg', 'webp', 'gif', 'bmp'].includes(t)) return '#60a5fa';
  if (t === 'docx') return '#818cf8';
  if (['xlsx', 'xls', 'csv', 'tsv'].includes(t)) return '#34d399';
  if (t === 'pptx') return '#f97316'; // Orange-ish for PPTX
  return '#6b7a99';
}

function statusStyle(status) {
  if (status === 'done')       return { background: 'rgba(34,197,94,0.15)',   color: '#4ade80' };
  if (status === 'processing') return { background: 'rgba(251,191,36,0.15)', color: '#fbbf24' };
  if (status === 'error')      return { background: 'rgba(239,68,68,0.15)',   color: '#f87171' };
  return { background: 'rgba(107,122,153,0.15)', color: '#6b7a99' };
}

// ── Resource Mode (Dashboard) ─────────────────────────────────────────────────
function ResourceMode() {
  const fileInputRef = useRef(null);
  const [documents, setDocuments] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [uploadQueue, setUploadQueue] = useState([]); // [{name, status}]
  const [dragOver, setDragOver] = useState(false);
  const isUploading = uploadQueue.some((q) => q.status === 'uploading' || q.status === 'pending');

  useEffect(() => {
    uploadService.list().then((r) => setDocuments(r.documents || [])).catch(() => {});
  }, []);

  async function handleDelete(docId) {
    try {
      await uploadService.remove(docId);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
    } catch (err) {
      console.error('Delete failed', err);
    }
  }

  async function handleFiles(files) {
    const fileList = Array.from(files);
    if (!fileList.length) return;
    const initial = fileList.map((f) => ({ name: f.name, status: 'pending' }));
    setUploadQueue(initial);
    for (let i = 0; i < fileList.length; i++) {
      setUploadQueue((prev) => prev.map((q, idx) => idx === i ? { ...q, status: 'uploading' } : q));
      try {
        const result = await uploadService.upload(fileList[i], () => {});
        setDocuments((prev) => [result.document, ...prev]);
        if (i === 0) setSelectedDoc(result.document);
        setUploadQueue((prev) => prev.map((q, idx) => idx === i ? { ...q, status: 'done' } : q));
      } catch (err) {
        console.error('Upload failed', err);
        setUploadQueue((prev) => prev.map((q, idx) => idx === i ? { ...q, status: 'error' } : q));
      }
      if (i < fileList.length - 1) await new Promise((r) => setTimeout(r, 1500));
    }
  }

  function onDrop(e) {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
  }

  return (
    <div className="flex flex-col gap-1 py-2">

      {/* SOURCE MATERIAL */}
      <div className="panel-label">Source Material</div>

      {/* Upload zone */}
      <div
        className="mx-3 mb-2 rounded-xl p-4 text-center cursor-pointer transition-colors"
        style={{
          border: `2px dashed ${dragOver ? 'rgba(99,102,241,0.5)' : 'var(--card-border)'}`,
          background: dragOver ? 'rgba(99,102,241,0.05)' : 'var(--surface-hi)',
        }}
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        {isUploading ? (
          <>
            <span className="material-symbols-outlined text-2xl text-primary animate-spin block mb-1">progress_activity</span>
            <div className="text-xs text-text-muted">
              {uploadQueue.filter((q) => q.status === 'done').length} / {uploadQueue.length} uploaded
            </div>
          </>
        ) : (
          <>
            <span className="material-symbols-outlined text-2xl block mb-1" style={{ color: 'rgba(107,122,153,0.6)' }}>cloud_upload</span>
            <div className="text-xs text-text-muted">Upload Notes</div>
            <div className="text-[10px] text-text-muted/40 mt-0.5">PDF, JPG, DOCX, XLSX up to 20MB</div>
          </>
        )}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          hidden
          accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.docx,.xlsx,.csv,.pptx"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {/* RECENTLY ADDED */}
      {documents.length > 0 && (
        <>
          <div className="panel-label">Recently Added</div>
          {documents.slice(0, 4).map((doc) => (
            <div
              key={doc.id}
              className="group flex items-center gap-2.5 px-3 py-2 cursor-pointer transition-colors rounded-lg mx-1"
              style={{
                background: selectedDoc?.id === doc.id ? 'rgba(99,102,241,0.08)' : 'transparent',
              }}
              onMouseEnter={(e) => { if (selectedDoc?.id !== doc.id) e.currentTarget.style.background = 'var(--surface-hi)'; }}
              onMouseLeave={(e) => { if (selectedDoc?.id !== doc.id) e.currentTarget.style.background = 'transparent'; }}
              onClick={() => setSelectedDoc(doc)}
            >
              <span
                className="material-symbols-outlined text-base flex-shrink-0"
                style={{ color: docColor(doc.file_type) }}
              >
                {docIcon(doc.file_type)}
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-xs text-text-main truncate">{doc.file_name}</div>
                <div className="text-[10px] text-text-muted/50">
                  {doc.subject ? <span className="text-primary/60 mr-1">{doc.subject} ·</span> : null}
                  {formatDate(doc.created_at)}
                </div>
              </div>
              <button
                className="opacity-0 group-hover:opacity-100 transition-opacity text-text-muted/40 hover:text-red-400 flex-shrink-0"
                onClick={(e) => { e.stopPropagation(); handleDelete(doc.id); }}
                title="Delete"
              >
                <span className="material-symbols-outlined" style={{ fontSize: 14 }}>delete</span>
              </button>
            </div>
          ))}
        </>
      )}

      {/* DEEP ANALYSIS */}
      {selectedDoc && selectedDoc.status === 'done' && (
        <ConceptViewer documentId={selectedDoc.id} />
      )}
    </div>
  );
}

// ── Session Mode (StudySession) ───────────────────────────────────────────────
function SessionMode({ 
  answered = 0, 
  total = 0, 
  currentConcept = '', 
  onSimilarQuestion, 
  onExplainMistake, 
  onSaveToReview,
  onPrevious,
  onNext,
  canGoPrev,
  canGoNext,
  historyPosition
}) {
  const [tipIndex] = useState(() => Math.floor(Math.random() * PRO_TIPS.length));
  const [savedFlash, setSavedFlash] = useState(false);

  function saveToReview() {
    if (!onSaveToReview) return;
    onSaveToReview();
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 2000);
  }

  return (
    <div className="flex flex-col gap-1 py-2">

      {/* Question counter */}
      <div
        className="mx-3 mb-2 flex items-center justify-between px-4 py-3 rounded-xl"
        style={{ background: 'var(--surface-hi)', border: '1px solid var(--card-border)' }}
      >
        <div>
          <div className="text-[10px] text-text-muted/60 uppercase tracking-widest mb-1">
            {historyPosition ? 'Reviewing' : 'Session Progress'}
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-bold text-text-main font-display">
              {historyPosition ? historyPosition.split(' / ')[0] : answered}
            </span>
            <span className="text-text-muted/40 text-lg">
              / {historyPosition ? historyPosition.split(' / ')[1] : (total || '—')}
            </span>
          </div>
        </div>
        <span className="material-symbols-outlined text-2xl text-text-muted/20">
          {historyPosition ? 'history' : 'quiz'}
        </span>
      </div>

      {/* Previous / Next */}
      <div className="flex gap-2 px-3 mb-2">
        <button 
          className="flex-1 btn-outline text-xs py-2 flex items-center justify-center gap-1"
          onClick={onPrevious}
          disabled={!canGoPrev}
          style={{ opacity: canGoPrev ? 1 : 0.4 }}
        >
          <span className="material-symbols-outlined text-sm">chevron_left</span>
          Previous
        </button>
        <button 
          className="flex-1 btn-outline text-xs py-2 flex items-center justify-center gap-1"
          onClick={onNext}
          disabled={!canGoNext}
          style={{ opacity: canGoNext ? 1 : 0.4 }}
        >
          Next
          <span className="material-symbols-outlined text-sm">chevron_right</span>
        </button>
      </div>

      {/* Action Hub */}
      <div className="panel-label">Actions</div>
      <div className="px-3 flex flex-col gap-1.5">
        <button className="action-btn" onClick={onSimilarQuestion}>
          <span className="material-symbols-outlined text-base" style={{ color: 'rgba(192,193,255,0.6)' }}>sync</span>
          Similar Question
          <span className="material-symbols-outlined text-sm ml-auto" style={{ color: 'rgba(107,122,153,0.3)' }}>chevron_right</span>
        </button>
        <button className="action-btn" onClick={onExplainMistake}>
          <span className="material-symbols-outlined text-base" style={{ color: 'rgba(255,183,131,0.6)' }}>help</span>
          What did I do wrong?
          <span className="material-symbols-outlined text-sm ml-auto" style={{ color: 'rgba(107,122,153,0.3)' }}>chevron_right</span>
        </button>
        <button className="action-btn" onClick={saveToReview} style={savedFlash ? { borderColor: 'rgba(52,211,153,0.4)', background: 'rgba(52,211,153,0.06)' } : {}}>
          <span className="material-symbols-outlined text-base" style={{ color: savedFlash ? '#34d399' : 'rgba(52,211,153,0.6)' }}>
            {savedFlash ? 'bookmark' : 'bookmark_add'}
          </span>
          {savedFlash ? 'Saved!' : 'Save to Review Deck'}
          <span className="material-symbols-outlined text-sm ml-auto" style={{ color: 'rgba(107,122,153,0.3)' }}>chevron_right</span>
        </button>
      </div>

      {/* Pro Tip */}
      <div className="panel-label">Pro Tip</div>
      <div
        className="mx-3 p-4 rounded-xl"
        style={{ background: 'var(--surface-hi)', border: '1px solid var(--card-border)' }}
      >
        <p className="text-xs text-text-muted leading-relaxed">{PRO_TIPS[tipIndex]}</p>
      </div>

      {/* Tutor Me */}
      <div className="panel-label">Tutor Me</div>
      <TutorMe concept={currentConcept} />

      {/* AI Core status */}
      <div
        className="mx-3 mt-3 flex items-center gap-2 px-3 py-2 rounded-xl"
        style={{ background: 'var(--surface-hi)' }}
      >
        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse flex-shrink-0" />
        <span className="text-xs text-text-muted font-semibold">AI CORE</span>
        <span className="text-xs text-text-muted/40 ml-auto">Gemini 2.5 Flash Lite</span>
      </div>
    </div>
  );
}

// ── Main Export ───────────────────────────────────────────────────────────────
export default function RightSidebar({ mode = 'resource', ...props }) {
  return mode === 'session' ? <SessionMode {...props} /> : <ResourceMode />;
}
