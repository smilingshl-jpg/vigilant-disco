import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { uploadService } from '../../services/uploadService';
import { performanceService } from '../../services/performanceService';

const PRO_TIPS = [
  'Space repetition: review material 1, 3, 7 days after learning.',
  'Active recall beats re-reading — test yourself instead.',
  'Study in 25-minute focused blocks with 5-minute breaks.',
  'Explain concepts aloud to find gaps in your understanding.',
  'Connect new ideas to things you already know.',
];

export default function LeftSidebar({ mode = 'dashboard', tacType, onTacChange, onGenerateQuiz }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [weakConcepts, setWeakConcepts] = useState([]);
  const [openFolders, setOpenFolders] = useState({});
  const [activeUnit, setActiveUnit] = useState(null);

  useEffect(() => {
    uploadService.list().then((r) => setDocuments(r.documents || [])).catch(() => {});
    performanceService.getConcepts().then((r) => {
      const sorted = (r.concepts || []).sort((a, b) => (a.avg_score ?? 100) - (b.avg_score ?? 100));
      setWeakConcepts(sorted.slice(0, 3));
    }).catch(() => {});
  }, []);

  function toggleFolder(id) {
    setOpenFolders((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const initials = user?.name?.[0]?.toUpperCase() ?? 'U';
  const firstName = user?.name?.split(' ')[0] ?? 'Scholar';

  // Group documents as "subjects" — each doc is a unit
  const subjects = documents.reduce((acc, doc) => {
    const ext = doc.file_name?.split('.').pop()?.toUpperCase() ?? 'FILE';
    const group = ext === 'PDF' ? 'Documents' : ext.match(/PNG|JPG|JPEG|WEBP/) ? 'Images' : 'Other';
    if (!acc[group]) acc[group] = [];
    acc[group].push(doc);
    return acc;
  }, {});

  const TAC_TYPES = [
    { key: 'K', label: 'Knowledge'      },
    { key: 'A', label: 'Application'    },
    { key: 'T', label: 'Thinking'       },
    { key: 'C', label: 'Communication'  },
  ];

  return (
    <div className="flex flex-col h-full pb-20">

      {/* ── User Card ─────────────────────────────────────────────── */}
      <div className="p-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #6366f1, #c0c1ff)' }}
          >
            {initials}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-text-main truncate">{user?.name ?? 'Scholar'}</div>
            <div className="text-xs text-text-muted">Level 2 · Active</div>
          </div>
        </div>

        {/* Current Focus */}
        <div
          className="mt-3 px-3 py-2 rounded-lg"
          style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}
        >
          <div className="text-[10px] text-text-muted/60 uppercase tracking-widest mb-1">Current Focus</div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-main truncate">
              {weakConcepts[0]?.name ?? 'Upload notes to begin'}
            </span>
            <span
              className="text-[10px] px-1.5 py-0.5 rounded flex-shrink-0 ml-2"
              style={{ background: 'rgba(34,197,94,0.15)', color: '#4ade80' }}
            >
              Active
            </span>
          </div>
        </div>
      </div>

      {/* ── SUBJECTS — Folder Tree ────────────────────────────────── */}
      <div className="px-2 pt-1">
        <div className="panel-label">Subjects</div>
        {Object.keys(subjects).length === 0 && (
          <div className="px-3 py-2 text-xs text-text-muted/50 italic">
            No documents yet — upload to begin
          </div>
        )}
        {Object.entries(subjects).map(([groupName, docs]) => (
          <div key={groupName}>
            <div
              className="folder-item"
              onClick={() => toggleFolder(groupName)}
            >
              <span className="material-symbols-outlined text-base text-text-muted/50">
                {openFolders[groupName] ? 'expand_more' : 'chevron_right'}
              </span>
              <span className="material-symbols-outlined text-base" style={{ color: 'rgba(192,193,255,0.6)' }}>
                folder
              </span>
              <span className="flex-1 truncate">{groupName}</span>
              <span className="text-xs text-text-muted/40">{docs.length}</span>
            </div>
            {openFolders[groupName] && docs.map((doc) => (
              <div
                key={doc.id}
                className={`unit-item ${activeUnit === doc.id ? 'active' : ''}`}
                onClick={() => setActiveUnit(doc.id)}
              >
                <span className="material-symbols-outlined text-xs">description</span>
                <span className="truncate">{doc.file_name}</span>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* ── NAVIGATION ───────────────────────────────────────────── */}
      <div className="px-2 pt-1">
        <div className="panel-label">Navigation</div>
        {[
          { icon: 'space_dashboard', label: 'Control Panel', to: '/' },
          { icon: 'layers',          label: 'Topics',        to: '/upload' },
          { icon: 'quiz',            label: 'Questions',     to: '/study'  },
        ].map(({ icon, label, to }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `folder-item ${isActive ? 'active' : ''}`}
          >
            <span className="material-symbols-outlined text-base">{icon}</span>
            {label}
          </NavLink>
        ))}
      </div>

      {/* ── FILTER QUESTION TYPE (session mode only) ──────────────── */}
      {mode === 'session' && (
        <div className="px-2 pt-1">
          <div className="panel-label">Filter Question Type</div>
          {TAC_TYPES.map(({ key, label }) => (
            <label key={key} className="folder-item cursor-pointer">
              <input
                type="radio"
                name="tacType"
                value={key}
                checked={tacType === key}
                onChange={() => onTacChange && onTacChange(key)}
                className="w-3.5 h-3.5 flex-shrink-0"
                style={{ accentColor: '#6366f1' }}
              />
              {label}
            </label>
          ))}
        </div>
      )}

      {/* ── PRIORITY REVIEW ──────────────────────────────────────── */}
      {weakConcepts.length > 0 && (
        <div className="px-0 pt-1">
          <div className="panel-label">Priority Review</div>
          {weakConcepts.map((c) => {
            const score = c.avg_score ?? 0;
            const isHigh = score < 40;
            return (
              <div
                key={c.concept_id ?? c.name}
                className={`priority-pill ${isHigh ? 'high' : 'medium'} cursor-pointer`}
                onClick={() => navigate('/study')}
              >
                <span className="truncate text-sm">{c.name}</span>
                <span className="material-symbols-outlined text-sm flex-shrink-0">
                  {isHigh ? 'priority_high' : 'arrow_downward'}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Generate Quiz — pinned bottom ────────────────────────── */}
      <div
        className="absolute bottom-0 left-0 right-0 p-4"
        style={{ borderTop: '1px solid rgba(255,255,255,0.05)', background: '#0f172a' }}
      >
        <button
          className="btn-primary w-full flex items-center justify-center gap-2 text-sm py-2.5"
          onClick={onGenerateQuiz ?? (() => navigate('/study'))}
        >
          <span className="material-symbols-outlined text-base">auto_awesome</span>
          Generate Quiz
        </button>
      </div>
    </div>
  );
}
