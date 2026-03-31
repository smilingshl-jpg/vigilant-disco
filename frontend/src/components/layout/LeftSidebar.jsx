import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { uploadService } from '../../services/uploadService';
import { performanceService } from '../../services/performanceService';

function difficultyColor(d) {
  if (d <= 2) return '#34d399';
  if (d === 3) return '#fbbf24';
  return '#f87171';
}

const QUESTION_TYPES = [
  { key: 'short_answer', label: 'Short Answer',    icon: 'edit_note'    },
  { key: 'mcq',          label: 'Multiple Choice', icon: 'checklist'    },
  { key: 'written',      label: 'Written',          icon: 'article'      },
  { key: 'multi_step',   label: 'Multi-Step',       icon: 'account_tree' },
  { key: 'mixed',        label: 'Mixed',            icon: 'shuffle'      },
];

const TAC_TYPES = [
  { key: 'K', label: 'Knowledge'     },
  { key: 'A', label: 'Application'   },
  { key: 'T', label: 'Thinking'      },
  { key: 'C', label: 'Communication' },
  { key: 'M', label: 'Mixed'         },
];

export default function LeftSidebar({
  mode = 'dashboard',
  tacType,
  onTacChange,
  questionType,
  onQuestionTypeChange,
  difficulty = 2,
  onDifficultyChange,
  onGenerateQuiz,
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [weakConcepts, setWeakConcepts] = useState([]);
  const [openFolders, setOpenFolders] = useState({});
  const [activeUnit, setActiveUnit] = useState(null);
  const [editingFolder, setEditingFolder] = useState(null); // { groupName, value }

  useEffect(() => {
    uploadService.list().then((r) => {
      const docs = r.documents || [];
      setDocuments(docs);
      const groups = {};
      docs.forEach((doc) => { groups[getDocGroup(doc)] = true; });
      setOpenFolders(groups);
    }).catch(() => {});

    performanceService.getConcepts().then((r) => {
      const sorted = (r.concepts || []).sort((a, b) => (a.avg_score ?? 100) - (b.avg_score ?? 100));
      setWeakConcepts(sorted.slice(0, 3));
    }).catch(() => {});
  }, []);

  function getFileTypeGroup(fileName) {
    const ext = fileName?.split('.').pop()?.toUpperCase() ?? 'FILE';
    if (ext === 'PDF') return 'Documents';
    if (ext.match(/PNG|JPG|JPEG|WEBP/)) return 'Images';
    if (ext.match(/DOCX|DOC/)) return 'Documents';
    if (ext.match(/XLSX|XLS|CSV/)) return 'Spreadsheets';
    return 'Other';
  }

  function getDocGroup(doc) {
    return doc.subject || getFileTypeGroup(doc.file_name);
  }

  function toggleFolder(id) {
    setOpenFolders((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function handleDelete(docId) {
    try {
      await uploadService.remove(docId);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
    } catch (err) {
      console.error('Delete failed', err);
    }
  }

  function startRenameFolder(groupName, e) {
    e.stopPropagation();
    setEditingFolder({ groupName, value: groupName });
  }

  async function commitRenameFolder(oldName) {
    if (!editingFolder || editingFolder.value.trim() === '' || editingFolder.value === oldName) {
      setEditingFolder(null);
      return;
    }
    const newName = editingFolder.value.trim();
    const docsInGroup = documents.filter((d) => getDocGroup(d) === oldName);
    setDocuments((prev) => prev.map((d) =>
      getDocGroup(d) === oldName ? { ...d, subject: newName } : d
    ));
    setOpenFolders((prev) => {
      const next = { ...prev };
      delete next[oldName];
      next[newName] = true;
      return next;
    });
    setEditingFolder(null);
    for (const doc of docsInGroup) {
      try { await uploadService.setSubject(doc.id, newName); } catch (err) { console.error(err); }
    }
  }

  const initials = user?.name?.[0]?.toUpperCase() ?? 'U';

  // Group documents by subject (or file-type fallback)
  const subjects = documents.reduce((acc, doc) => {
    const group = getDocGroup(doc);
    if (!acc[group]) acc[group] = [];
    acc[group].push(doc);
    return acc;
  }, {});

  const dColor = difficultyColor(difficulty);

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
            <div className="folder-item group/folder" onClick={() => toggleFolder(groupName)}>
              <span className="material-symbols-outlined text-base text-text-muted/50">
                {openFolders[groupName] ? 'expand_more' : 'chevron_right'}
              </span>
              <span className="material-symbols-outlined text-base" style={{ color: 'rgba(192,193,255,0.6)' }}>
                folder
              </span>
              {editingFolder?.groupName === groupName ? (
                <input
                  autoFocus
                  className="flex-1 bg-transparent text-xs text-text-main outline-none border-b border-primary/60 py-0.5"
                  value={editingFolder.value}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setEditingFolder((prev) => ({ ...prev, value: e.target.value }))}
                  onBlur={() => commitRenameFolder(groupName)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitRenameFolder(groupName);
                    if (e.key === 'Escape') setEditingFolder(null);
                  }}
                />
              ) : (
                <span className="flex-1 truncate">{groupName}</span>
              )}
              <button
                className="opacity-0 group-hover/folder:opacity-100 transition-opacity text-text-muted/40 hover:text-primary/70 flex-shrink-0"
                onClick={(e) => startRenameFolder(groupName, e)}
                title="Rename folder"
              >
                <span className="material-symbols-outlined" style={{ fontSize: 13 }}>edit</span>
              </button>
              <span className="text-xs text-text-muted/40 flex-shrink-0">{docs.length}</span>
            </div>
            {openFolders[groupName] && docs.map((doc) => (
              <div
                key={doc.id}
                className={`unit-item group ${activeUnit === doc.id ? 'active' : ''}`}
                onClick={() => setActiveUnit(doc.id)}
              >
                <span className="material-symbols-outlined text-xs flex-shrink-0">description</span>
                <span className="truncate flex-1">{doc.file_name}</span>
                <button
                  className="opacity-0 group-hover:opacity-100 transition-opacity ml-1 text-text-muted/40 hover:text-red-400"
                  onClick={(e) => { e.stopPropagation(); handleDelete(doc.id); }}
                  title="Delete"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 14 }}>delete</span>
                </button>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* ── NAVIGATION ───────────────────────────────────────────── */}
      <div className="px-2 pt-1">
        <div className="panel-label">Navigation</div>
        {[
          { icon: 'space_dashboard', label: 'Dashboard',     to: '/'       },
          { icon: 'layers',          label: 'My Files',      to: '/upload' },
          { icon: 'quiz',            label: 'Study Session', to: '/study'  },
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

      {/* ── SESSION MODE FILTERS ─────────────────────────────────── */}
      {mode === 'session' && (
        <>
          {/* Layer 1 — Question Format */}
          <div className="px-2 pt-1">
            <div className="panel-label">Question Format</div>
            {QUESTION_TYPES.map(({ key, label, icon }) => (
              <label key={key} className="folder-item cursor-pointer">
                <input
                  type="radio"
                  name="questionType"
                  value={key}
                  checked={questionType === key}
                  onChange={() => onQuestionTypeChange && onQuestionTypeChange(key)}
                  className="w-3.5 h-3.5 flex-shrink-0"
                  style={{ accentColor: '#6366f1' }}
                />
                <span className="material-symbols-outlined text-sm text-text-muted/50">{icon}</span>
                {label}
              </label>
            ))}
          </div>

          {/* Layer 2 — TAC Type */}
          <div className="px-2 pt-1">
            <div className="panel-label">Question Category</div>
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

          {/* Layer 3 — Difficulty Slider */}
          <div className="px-3 pt-1 pb-2">
            <div className="flex items-center justify-between mb-2">
              <div className="panel-label !mt-0 !mb-0 !px-0">Difficulty</div>
              <span className="text-xs font-bold" style={{ color: dColor }}>{difficulty}/5</span>
            </div>
            <input
              type="range"
              min="1"
              max="5"
              step="1"
              value={difficulty}
              onChange={(e) => onDifficultyChange && onDifficultyChange(Number(e.target.value))}
              className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
              style={{ accentColor: dColor }}
            />
            <div className="flex justify-between text-[9px] text-text-muted/40 mt-1 px-0.5">
              <span>Easy</span>
              <span>Medium</span>
              <span>Hard</span>
            </div>
          </div>
        </>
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
