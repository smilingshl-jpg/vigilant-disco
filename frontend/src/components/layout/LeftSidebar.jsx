import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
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

// Reordered to K, T, A, C to match rubric
const TAC_TYPES = [
  { key: 'K', label: 'K — Knowledge'     },
  { key: 'T', label: 'T — Thinking'      },
  { key: 'A', label: 'A — Application'   },
  { key: 'C', label: 'C — Communication' },
  { key: 'M', label: 'Mixed'             },
];

// ── Build recursive folder tree from flat subject paths ───────────────────────
// subject = "Science/Biology/Cells" → nested tree nodes
function buildTree(docs, customFolderPaths) {
  const root = {}; // { [name]: { path, children, docs } }

  function getOrCreate(node, segments, fullPath) {
    if (segments.length === 0) return;
    const [head, ...rest] = segments;
    if (!node[head]) node[head] = { path: fullPath.slice(0, fullPath.lastIndexOf(head) + head.length) || head, children: {}, docs: [] };
    if (rest.length === 0) return node[head];
    getOrCreate(node[head].children, rest, fullPath);
  }

  // Insert docs
  docs.forEach((doc) => {
    const subject = doc.subject || getFileTypeGroup(doc.file_name);
    const segments = subject.split('/').map((s) => s.trim()).filter(Boolean);
    let node = root;
    let pathSoFar = '';
    segments.forEach((seg, i) => {
      pathSoFar = i === 0 ? seg : `${pathSoFar}/${seg}`;
      if (!node[seg]) node[seg] = { path: pathSoFar, children: {}, docs: [] };
      if (i === segments.length - 1) node[seg].docs.push(doc);
      else node = node[seg].children;
    });
  });

  // Insert custom (empty) folders
  customFolderPaths.forEach((path) => {
    const segments = path.split('/').map((s) => s.trim()).filter(Boolean);
    let node = root;
    let pathSoFar = '';
    segments.forEach((seg, i) => {
      pathSoFar = i === 0 ? seg : `${pathSoFar}/${seg}`;
      if (!node[seg]) node[seg] = { path: pathSoFar, children: {}, docs: [] };
      node = node[seg].children;
    });
  });

  return root;
}

function getFileTypeGroup(fileName) {
  const ext = fileName?.split('.').pop()?.toUpperCase() ?? 'FILE';
  if (ext === 'PDF') return 'Documents';
  if (ext.match(/PNG|JPG|JPEG|WEBP/)) return 'Images';
  if (ext.match(/DOCX|DOC/)) return 'Documents';
  if (ext.match(/XLSX|XLS|CSV/)) return 'Spreadsheets';
  return 'Other';
}

// ── Recursive FolderNode ──────────────────────────────────────────────────────
function FolderNode({ name, node, depth = 0, openFolders, toggleFolder, editingFolder, setEditingFolder, cancellingRename, commitRenameFolder, handleDelete, activeUnit, setActiveUnit, dragOverFolder, setDragOverFolder, handleDropOnFolder, onCreateSubfolder, onDragFolder }) {
  const { path, children, docs } = node;
  const isOpen = openFolders[path];
  const isEditing = editingFolder?.path === path;
  const isDragOver = dragOverFolder === path;
  const hasChildren = Object.keys(children).length > 0;
  const indent = depth * 12;

  return (
    <div>
      {/* Folder header */}
      <div
        className="folder-item group/folder"
        style={{ paddingLeft: 8 + indent }}
        onClick={() => toggleFolder(path)}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setDragOverFolder(path); }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragOverFolder(null); }}
        onDrop={(e) => handleDropOnFolder(e, path)}
        draggable
        onDragStart={(e) => {
          e.stopPropagation();
          e.dataTransfer.setData('folderPath', path);
          e.dataTransfer.setData('folderName', name);
          e.dataTransfer.effectAllowed = 'move';
        }}
      >
        <span className="material-symbols-outlined text-base text-text-muted/50">
          {isOpen ? 'expand_more' : 'chevron_right'}
        </span>
        <span className="material-symbols-outlined text-base" style={{ color: isDragOver ? '#6366f1' : 'rgba(192,193,255,0.6)' }}>
          {isDragOver ? 'folder_open' : 'folder'}
        </span>

        {isEditing ? (
          <input
            autoFocus
            className="flex-1 bg-transparent text-xs text-text-main outline-none border-b py-0.5"
            style={{ borderBottomColor: 'var(--primary)' }}
            value={editingFolder.value}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => setEditingFolder((prev) => ({ ...prev, value: e.target.value }))}
            onBlur={(e) => commitRenameFolder(path, name, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.target.blur();
              if (e.key === 'Escape') { cancellingRename.current = true; setEditingFolder(null); }
            }}
          />
        ) : (
          <span className="flex-1 truncate">{name}</span>
        )}

        {/* Subfolder create button */}
        <button
          className="opacity-0 group-hover/folder:opacity-100 transition-opacity text-text-muted/40 hover:text-primary/70 flex-shrink-0"
          onClick={(e) => { e.stopPropagation(); onCreateSubfolder(path); }}
          title="New subfolder"
        >
          <span className="material-symbols-outlined" style={{ fontSize: 13 }}>create_new_folder</span>
        </button>

        {/* Rename button */}
        <button
          className="opacity-0 group-hover/folder:opacity-100 transition-opacity text-text-muted/40 hover:text-primary/70 flex-shrink-0"
          onClick={(e) => { e.stopPropagation(); setEditingFolder({ path, value: name }); }}
          title="Rename"
        >
          <span className="material-symbols-outlined" style={{ fontSize: 13 }}>edit</span>
        </button>

        <span className="text-xs text-text-muted/40 flex-shrink-0">{docs.length + countAllDocs(children)}</span>
      </div>

      {/* Children */}
      {isOpen && (
        <div>
          {/* Nested folder children */}
          {Object.entries(children).map(([childName, childNode]) => (
            <FolderNode
              key={childNode.path}
              name={childName}
              node={childNode}
              depth={depth + 1}
              openFolders={openFolders}
              toggleFolder={toggleFolder}
              editingFolder={editingFolder}
              setEditingFolder={setEditingFolder}
              cancellingRename={cancellingRename}
              commitRenameFolder={commitRenameFolder}
              handleDelete={handleDelete}
              activeUnit={activeUnit}
              setActiveUnit={setActiveUnit}
              dragOverFolder={dragOverFolder}
              setDragOverFolder={setDragOverFolder}
              handleDropOnFolder={handleDropOnFolder}
              onCreateSubfolder={onCreateSubfolder}
              onDragFolder={onDragFolder}
            />
          ))}

          {/* Docs in this folder */}
          {docs.map((doc) => (
            <div
              key={doc.id}
              className={`unit-item group ${activeUnit === doc.id ? 'active' : ''}`}
              style={{ paddingLeft: 16 + indent, cursor: 'grab' }}
              draggable
              onDragStart={(e) => {
                e.stopPropagation();
                e.dataTransfer.setData('docId', doc.id);
                e.dataTransfer.setData('fromPath', path);
                e.dataTransfer.effectAllowed = 'move';
              }}
              onClick={() => setActiveUnit(doc.id)}
            >
              <span className="material-symbols-outlined text-xs flex-shrink-0" style={{ color: 'rgba(148,163,184,0.3)' }}>drag_indicator</span>
              <span className="material-symbols-outlined text-xs flex-shrink-0">description</span>
              <span className="truncate flex-1">{doc.file_name}</span>
              <button
                className="opacity-0 group-hover:opacity-100 transition-opacity ml-1 text-text-muted/40 hover:text-red-400"
                onClick={(e) => { e.stopPropagation(); handleDelete(doc.id); }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 14 }}>delete</span>
              </button>
            </div>
          ))}

          {/* Empty drop hint */}
          {docs.length === 0 && Object.keys(children).length === 0 && (
            <div className="unit-item text-text-muted/25 italic pointer-events-none" style={{ paddingLeft: 16 + indent }}>
              <span className="material-symbols-outlined text-xs">folder_open</span>
              <span>Drop files here</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function countAllDocs(children) {
  return Object.values(children).reduce((n, c) => n + c.docs.length + countAllDocs(c.children), 0);
}

// ── Main LeftSidebar ──────────────────────────────────────────────────────────
export default function LeftSidebar({
  mode = 'dashboard',
  tacType,
  onTacChange,
  questionType,
  onQuestionTypeChange,
  difficulty = 2,
  onDifficultyChange,
  onGenerateQuiz,
  isAdaptive = false,
  onResetDifficulty,
  onNavigate,
}) {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const userId = user?.id ?? 'guest';
  const SESSION_KEY = `study_sessions_${userId}`;
  const DECK_KEY = `review_deck_${userId}`;
  const [documents, setDocuments] = useState([]);
  const [weakConcepts, setWeakConcepts] = useState([]);
  const [openFolders, setOpenFolders] = useState({});
  const [activeUnit, setActiveUnit] = useState(null);
  const [editingFolder, setEditingFolder] = useState(null); // { path, value }
  const [customFolderPaths, setCustomFolderPaths] = useState([]);
  const [dragOverFolder, setDragOverFolder] = useState(null);
  const cancellingRename = useRef(false);
  const [savedSessions, setSavedSessions] = useState([]);
  const [reviewDeck, setReviewDeck] = useState([]);

  useEffect(() => {
    uploadService.list().then((r) => {
      const docs = r.documents || [];
      setDocuments(docs);
      // Open all top-level folders by default
      const groups = {};
      docs.forEach((doc) => {
        const top = (doc.subject || getFileTypeGroup(doc.file_name)).split('/')[0];
        groups[top] = true;
      });
      setOpenFolders(groups);
    }).catch(() => {});

    performanceService.getConcepts().then((r) => {
      const sorted = (r.concepts || []).sort((a, b) => (a.avg_score ?? 100) - (b.avg_score ?? 100));
      setWeakConcepts(sorted.slice(0, 3));
    }).catch(() => {});

    try {
      const sessions = JSON.parse(localStorage.getItem(SESSION_KEY) || '[]');
      setSavedSessions(sessions.filter((s) => !s.completed && s.log?.length > 0).slice(0, 5));
    } catch {}
    try {
      const deck = JSON.parse(localStorage.getItem(DECK_KEY) || '[]');
      setReviewDeck(deck.slice(0, 5));
    } catch {}

    function refreshDeck() {
      try {
        const deck = JSON.parse(localStorage.getItem(DECK_KEY) || '[]');
        setReviewDeck(deck.slice(0, 5));
      } catch {}
    }
    function refreshSessions() {
      try {
        const sessions = JSON.parse(localStorage.getItem(SESSION_KEY) || '[]');
        setSavedSessions(sessions.filter((s) => !s.completed && s.log?.length > 0).slice(0, 5));
      } catch {}
    }
    window.addEventListener('reviewDeckUpdated', refreshDeck);
    window.addEventListener('sessionSaved', refreshSessions);
    return () => {
      window.removeEventListener('reviewDeckUpdated', refreshDeck);
      window.removeEventListener('sessionSaved', refreshSessions);
    };
  }, []);

  function toggleFolder(path) {
    setOpenFolders((prev) => ({ ...prev, [path]: !prev[path] }));
  }

  async function handleDelete(docId) {
    try {
      await uploadService.remove(docId);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
    } catch (err) { console.error(err); }
  }

  async function commitRenameFolder(oldPath, oldName, currentValue) {
    if (cancellingRename.current) { cancellingRename.current = false; return; }
    const newName = (currentValue ?? '').trim();
    setEditingFolder(null);
    if (!newName || newName === oldName) return;

    // Replace last segment of the path
    const parentPath = oldPath.includes('/') ? oldPath.slice(0, oldPath.lastIndexOf('/')) : '';
    const newPath = parentPath ? `${parentPath}/${newName}` : newName;

    // Update custom folders
    setCustomFolderPaths((prev) => prev.map((p) =>
      p === oldPath ? newPath : p.startsWith(oldPath + '/') ? newPath + p.slice(oldPath.length) : p
    ));

    // Update all docs whose subject starts with oldPath
    const affected = documents.filter((d) => {
      const s = d.subject || getFileTypeGroup(d.file_name);
      return s === oldPath || s.startsWith(oldPath + '/');
    });
    setDocuments((prev) => prev.map((d) => {
      const s = d.subject || getFileTypeGroup(d.file_name);
      if (s === oldPath) return { ...d, subject: newPath };
      if (s.startsWith(oldPath + '/')) return { ...d, subject: newPath + s.slice(oldPath.length) };
      return d;
    }));
    setOpenFolders((prev) => {
      const next = { ...prev };
      delete next[oldPath];
      next[newPath] = true;
      return next;
    });
    for (const doc of affected) {
      const s = doc.subject || getFileTypeGroup(doc.file_name);
      const updated = s === oldPath ? newPath : newPath + s.slice(oldPath.length);
      try { await uploadService.setSubject(doc.id, updated); } catch (err) { console.error(err); }
    }
  }

  function createTopLevelFolder() {
    const tree = buildTree(documents, customFolderPaths);
    let name = 'New Folder';
    let i = 2;
    while (tree[name]) { name = `New Folder ${i++}`; }
    setCustomFolderPaths((prev) => [...prev, name]);
    setOpenFolders((prev) => ({ ...prev, [name]: true }));
    setEditingFolder({ path: name, value: name });
  }

  function createSubfolder(parentPath) {
    let name = 'New Folder';
    let i = 2;
    const existing = new Set(customFolderPaths);
    while (existing.has(`${parentPath}/${name}`)) { name = `New Folder ${i++}`; }
    const newPath = `${parentPath}/${name}`;
    setCustomFolderPaths((prev) => [...prev, newPath]);
    setOpenFolders((prev) => ({ ...prev, [parentPath]: true, [newPath]: true }));
    setEditingFolder({ path: newPath, value: name });
  }

  async function handleDropOnFolder(e, targetPath) {
    e.preventDefault();
    e.stopPropagation();
    setDragOverFolder(null);

    const docId = e.dataTransfer.getData('docId');
    const folderPath = e.dataTransfer.getData('folderPath');

    if (docId) {
      // File drop — move doc to folder
      const fromPath = e.dataTransfer.getData('fromPath');
      if (fromPath === targetPath) return;
      setDocuments((prev) => prev.map((d) => d.id === docId ? { ...d, subject: targetPath } : d));
      try { await uploadService.setSubject(docId, targetPath); } catch (err) { console.error(err); }
    } else if (folderPath && folderPath !== targetPath && !targetPath.startsWith(folderPath + '/')) {
      // Folder drop — move entire folder into target
      const folderName = e.dataTransfer.getData('folderName');
      const newPath = `${targetPath}/${folderName}`;

      setCustomFolderPaths((prev) => prev
        .filter((p) => p !== folderPath && !p.startsWith(folderPath + '/'))
        .concat([newPath])
      );

      const affected = documents.filter((d) => {
        const s = d.subject || getFileTypeGroup(d.file_name);
        return s === folderPath || s.startsWith(folderPath + '/');
      });
      setDocuments((prev) => prev.map((d) => {
        const s = d.subject || getFileTypeGroup(d.file_name);
        if (s === folderPath) return { ...d, subject: newPath };
        if (s.startsWith(folderPath + '/')) return { ...d, subject: newPath + s.slice(folderPath.length) };
        return d;
      }));
      setOpenFolders((prev) => ({ ...prev, [targetPath]: true, [newPath]: true }));
      for (const doc of affected) {
        const s = doc.subject || getFileTypeGroup(doc.file_name);
        const updated = s === folderPath ? newPath : newPath + s.slice(folderPath.length);
        try { await uploadService.setSubject(doc.id, updated); } catch (err) { console.error(err); }
      }
    }
  }

  const tree = buildTree(documents, customFolderPaths);
  const initials = user?.name?.[0]?.toUpperCase() ?? 'U';
  const dColor = difficultyColor(difficulty);

  return (
    <div className="flex flex-col h-full pb-20">

      {/* ── User Card ─────────────────────────────────────────────── */}
      <div className="p-4" style={{ borderBottom: '1px solid var(--card-border)' }}>
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #6366f1, #818cf8)' }}
          >
            {initials}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-text-main truncate">{user?.name ?? 'Scholar'}</div>
            <div className="text-xs text-text-muted">Level 2 · Active</div>
          </div>
        </div>
        <div className="mt-3 px-3 py-2 rounded-lg" style={{ background: 'var(--surface-hi)', border: '1px solid var(--card-border)' }}>
          <div className="text-[10px] text-text-muted/60 uppercase tracking-widest mb-1">Current Focus</div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-main truncate">
              {weakConcepts[0]?.name ?? 'Upload notes to begin'}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded flex-shrink-0 ml-2" style={{ background: 'rgba(34,197,94,0.15)', color: '#4ade80' }}>
              Active
            </span>
          </div>
        </div>
      </div>

      {/* ── SUBJECTS — Nested Folder Tree ────────────────────────── */}
      <div className="px-2 pt-1">
        <div className="flex items-center justify-between pr-1">
          <div className="panel-label flex-1">Subjects</div>
          <button onClick={createTopLevelFolder} className="text-text-muted/40 hover:text-primary transition-colors flex-shrink-0 mb-1" title="New folder">
            <span className="material-symbols-outlined" style={{ fontSize: 15 }}>create_new_folder</span>
          </button>
        </div>

        {Object.keys(tree).length === 0 && (
          <div className="px-3 py-2 text-xs text-text-muted/50 italic">No documents yet — upload to begin</div>
        )}

        {Object.entries(tree).map(([name, node]) => (
          <FolderNode
            key={node.path}
            name={name}
            node={node}
            depth={0}
            openFolders={openFolders}
            toggleFolder={toggleFolder}
            editingFolder={editingFolder}
            setEditingFolder={setEditingFolder}
            cancellingRename={cancellingRename}
            commitRenameFolder={commitRenameFolder}
            handleDelete={handleDelete}
            activeUnit={activeUnit}
            setActiveUnit={setActiveUnit}
            dragOverFolder={dragOverFolder}
            setDragOverFolder={setDragOverFolder}
            handleDropOnFolder={handleDropOnFolder}
            onCreateSubfolder={createSubfolder}
            onDragFolder={() => {}}
          />
        ))}
      </div>

      {/* ── NAVIGATION ───────────────────────────────────────────── */}
      <div className="px-2 pt-1">
        <div className="panel-label">Navigation</div>
        {[
          { icon: 'space_dashboard', label: 'Dashboard',     to: '/'          },
          { icon: 'layers',          label: 'My Files',      to: '/upload'    },
          { icon: 'quiz',            label: 'Study Session', to: '/study'     },
          { icon: 'forum',           label: 'AI Chat',       to: '/chat'      },
          { icon: 'rate_review',     label: 'Feedback',      to: '/feedback'  },
        ].map(({ icon, label, to }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onNavigate ? (e) => { e.preventDefault(); onNavigate(to); } : undefined}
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
          <div className="px-2 pt-1">
            <div className="panel-label">Question Format</div>
            {QUESTION_TYPES.map(({ key, label, icon }) => (
              <label key={key} className="folder-item cursor-pointer">
                <input type="radio" name="questionType" value={key} checked={questionType === key}
                  onChange={() => onQuestionTypeChange && onQuestionTypeChange(key)}
                  className="w-3.5 h-3.5 flex-shrink-0" style={{ accentColor: '#6366f1' }} />
                <span className="material-symbols-outlined text-sm text-text-muted/50">{icon}</span>
                {label}
              </label>
            ))}
          </div>

          <div className="px-2 pt-1">
            <div className="panel-label">Question Category</div>
            {TAC_TYPES.map(({ key, label }) => (
              <label key={key} className="folder-item cursor-pointer">
                <input type="radio" name="tacType" value={key} checked={tacType === key}
                  onChange={() => onTacChange && onTacChange(key)}
                  className="w-3.5 h-3.5 flex-shrink-0" style={{ accentColor: '#6366f1' }} />
                {label}
              </label>
            ))}
          </div>

          {/* Difficulty — master slider with adaptive indicator */}
          <div className="px-3 pt-1 pb-2">
            <div className="flex items-center justify-between mb-2">
              <div className="panel-label !mt-0 !mb-0 !px-0">Difficulty</div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold" style={{ color: dColor }}>{difficulty}/5</span>
                {isAdaptive && (
                  <>
                    <span className="text-[9px] text-primary/60 font-medium">Auto</span>
                    <button onClick={onResetDifficulty} title="Reset to manual" className="text-text-muted/40 hover:text-primary transition-colors">
                      <span className="material-symbols-outlined" style={{ fontSize: 13 }}>restart_alt</span>
                    </button>
                  </>
                )}
              </div>
            </div>
            <input
              type="range" min="1" max="5" step="1" value={difficulty}
              onChange={(e) => onDifficultyChange && onDifficultyChange(Number(e.target.value))}
              className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
              style={{ accentColor: dColor }}
            />
            <div className="flex justify-between text-[9px] text-text-muted/40 mt-1 px-0.5">
              <span>Easy</span><span>Medium</span><span>Hard</span>
            </div>
          </div>
        </>
      )}

      {/* ── SAVED ────────────────────────────────────────────────── */}
      {(savedSessions.length > 0 || reviewDeck.length > 0) && (
        <div className="px-2 pt-1">
          <div className="panel-label">Saved</div>

          {savedSessions.map((s) => {
            const avg = s.log.length ? Math.round(s.log.reduce((a, l) => a + l.score, 0) / s.log.length) : 0;
            return (
              <button key={s.id} className="folder-item w-full text-left" onClick={() => navigate('/study', { state: { resumeSession: s } })}>
                <span className="material-symbols-outlined text-base" style={{ color: 'rgba(99,102,241,0.6)' }}>quiz</span>
                <div className="flex-1 min-w-0">
                  <div className="truncate text-xs font-medium text-text-main">{s.concept}</div>
                  <div className="text-[10px] text-text-muted/50">{s.log.length} Q · {avg}%</div>
                </div>
                <span className="material-symbols-outlined text-xs text-text-muted/30">history</span>
              </button>
            );
          })}

          {reviewDeck.map((item, i) => (
            <button key={i} className="folder-item w-full text-left" onClick={() => navigate('/study', { state: { reviewItem: item } })}>
              <span className="material-symbols-outlined text-base" style={{ color: 'rgba(52,211,153,0.5)' }}>bookmark</span>
              <div className="flex-1 min-w-0">
                <div className="truncate text-xs font-medium text-text-main">{item.concept}</div>
                <div className="text-[10px] text-text-muted/50 truncate">{item.question?.slice(0, 40)}…</div>
              </div>
            </button>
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
              <div key={c.concept_id ?? c.name} className={`priority-pill ${isHigh ? 'high' : 'medium'} cursor-pointer`} onClick={() => navigate('/study')}>
                <span className="truncate text-sm">{c.name}</span>
                <span className="material-symbols-outlined text-sm flex-shrink-0">{isHigh ? 'priority_high' : 'arrow_downward'}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Generate Quiz + Theme toggle ─────────────────────────── */}
      <div className="absolute bottom-0 left-0 right-0 p-4 space-y-2" style={{ borderTop: '1px solid var(--card-border)', background: 'var(--surface)' }}>
        <button className="btn-primary w-full flex items-center justify-center gap-2 text-sm py-2.5"
          onClick={onGenerateQuiz ?? (() => navigate('/study'))}>
          <span className="material-symbols-outlined text-base">auto_awesome</span>
          Generate Quiz
        </button>
        <button
          onClick={toggle}
          className="w-full flex items-center justify-center gap-2 text-xs py-2 rounded-xl transition-all"
          style={{ background: 'var(--surface-hi)', color: 'var(--text-muted)', border: '1px solid var(--card-border)' }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
            {theme === 'dark' ? 'light_mode' : 'dark_mode'}
          </span>
          {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        </button>
      </div>
    </div>
  );
}
