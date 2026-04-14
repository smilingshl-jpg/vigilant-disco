import { useState, useEffect, useRef } from 'react';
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

const TAC_TYPES = [
  { key: 'K', label: 'K — Knowledge'     },
  { key: 'T', label: 'T — Thinking'      },
  { key: 'A', label: 'A — Application'   },
  { key: 'C', label: 'C — Communication' },
  { key: 'M', label: 'Mixed'             },
];


// ── Build recursive folder tree from flat subject paths ───────────────────────
function buildTree(docs, customFolderPaths) {
  const root = {};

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
function FolderNode({ name, node, depth = 0, openFolders, toggleFolder, editingFolder, setEditingFolder, cancellingRename, commitRenameFolder, handleDelete, activeUnit, setActiveUnit, dragOverFolder, setDragOverFolder, handleDropOnFolder, onCreateSubfolder, onDragFolder, onOpenViewer }) {
  const { path, children, docs } = node;
  const isOpen = openFolders[path];
  const isEditing = editingFolder?.path === path;
  const isDragOver = dragOverFolder === path;
  const indent = depth * 12;

  return (
    <div>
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

        <button
          className="opacity-0 group-hover/folder:opacity-100 transition-opacity text-text-muted/40 hover:text-primary/70 flex-shrink-0"
          onClick={(e) => { e.stopPropagation(); onCreateSubfolder(path); }}
          title="New subfolder"
        >
          <span className="material-symbols-outlined" style={{ fontSize: 13 }}>create_new_folder</span>
        </button>

        <button
          className="opacity-0 group-hover/folder:opacity-100 transition-opacity text-text-muted/40 hover:text-primary/70 flex-shrink-0"
          onClick={(e) => { e.stopPropagation(); setEditingFolder({ path, value: name }); }}
          title="Rename"
        >
          <span className="material-symbols-outlined" style={{ fontSize: 13 }}>edit</span>
        </button>

        <span className="text-xs text-text-muted/40 flex-shrink-0">{docs.length + countAllDocs(children)}</span>
      </div>

      {isOpen && (
        <div>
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
              onOpenViewer={onOpenViewer}
            />
          ))}

          {docs.map((doc) => (
            <div
              key={doc.id}
              className={`unit-item group ${activeUnit === doc.id ? 'active' : ''}`}
              style={{ paddingLeft: 16 + indent, cursor: 'pointer' }}
              draggable
              onDragStart={(e) => {
                e.stopPropagation();
                e.dataTransfer.setData('docId', doc.id);
                e.dataTransfer.setData('fromPath', path);
                e.dataTransfer.effectAllowed = 'move';
              }}
              onClick={() => { setActiveUnit(doc.id); onOpenViewer(doc); }}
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

// ── Section divider ───────────────────────────────────────────────────────────
function SectionLabel({ children, action }) {
  return (
    <div
      className="flex items-center justify-between px-3 pt-3 pb-1"
      style={{ borderTop: '1px solid var(--card-border)' }}
    >
      <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', opacity: 0.6 }}>
        {children}
      </span>
      {action}
    </div>
  );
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
  const [editingFolder, setEditingFolder] = useState(null);
  const [customFolderPaths, setCustomFolderPaths] = useState([]);
  const [dragOverFolder, setDragOverFolder] = useState(null);
  const cancellingRename = useRef(false);
  const [savedSessions, setSavedSessions] = useState([]);
  const [reviewDeck, setReviewDeck] = useState([]);
  const [viewerDoc, setViewerDoc] = useState(null);
  const [viewerUrl, setViewerUrl] = useState(null);
  const [viewerLoading, setViewerLoading] = useState(false);

  useEffect(() => {
    uploadService.list().then((r) => {
      const docs = r.documents || [];
      setDocuments(docs);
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

  async function openViewer(doc) {
    setViewerDoc({ id: doc.id, name: doc.file_name, fileType: doc.file_type });
    setViewerUrl(null);
    setViewerLoading(true);
    try {
      const url = await uploadService.getSignedUrl(doc.id);
      setViewerUrl(url);
    } catch {
      setViewerUrl(null);
    } finally {
      setViewerLoading(false);
    }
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

    const parentPath = oldPath.includes('/') ? oldPath.slice(0, oldPath.lastIndexOf('/')) : '';
    const newPath = parentPath ? `${parentPath}/${newName}` : newName;

    setCustomFolderPaths((prev) => prev.map((p) =>
      p === oldPath ? newPath : p.startsWith(oldPath + '/') ? newPath + p.slice(oldPath.length) : p
    ));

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
      const fromPath = e.dataTransfer.getData('fromPath');
      if (fromPath === targetPath) return;
      setDocuments((prev) => prev.map((d) => d.id === docId ? { ...d, subject: targetPath } : d));
      try { await uploadService.setSubject(docId, targetPath); } catch (err) { console.error(err); }
    } else if (folderPath && folderPath !== targetPath && !targetPath.startsWith(folderPath + '/')) {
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

  const [openFilter, setOpenFilter] = useState(null); // 'format' | 'category'

  const tree = buildTree(documents, customFolderPaths);
  const initials = user?.name?.[0]?.toUpperCase() ?? 'U';
  const dColor = difficultyColor(difficulty);

  const TAC_COLORS = theme === 'light' ? {
    K: { text: '#1d4ed8', bg: 'rgba(59,130,246,0.12)',  border: 'rgba(59,130,246,0.3)'   },
    T: { text: '#be185d', bg: 'rgba(236,72,153,0.12)',  border: 'rgba(236,72,153,0.3)'   },
    A: { text: '#047857', bg: 'rgba(16,185,129,0.12)',  border: 'rgba(16,185,129,0.3)'   },
    C: { text: '#92400e', bg: 'rgba(217,119,6,0.12)',   border: 'rgba(217,119,6,0.3)'    },
    M: { text: '#64748b', bg: 'rgba(100,116,139,0.1)',  border: 'rgba(100,116,139,0.2)'  },
  } : {
    K: { text: '#93c5fd', bg: 'rgba(96,165,250,0.22)',  border: 'rgba(96,165,250,0.4)'   },
    T: { text: '#f9a8d4', bg: 'rgba(244,114,182,0.22)', border: 'rgba(244,114,182,0.4)'  },
    A: { text: '#6ee7b7', bg: 'rgba(52,211,153,0.22)',  border: 'rgba(52,211,153,0.4)'   },
    C: { text: '#fcd34d', bg: 'rgba(251,191,36,0.22)',  border: 'rgba(251,191,36,0.4)'   },
    M: { text: '#6b7a99', bg: 'rgba(107,122,153,0.15)', border: 'rgba(107,122,153,0.28)' },
  };

  return (
    <>
    <div className="flex flex-col h-full">

      {/* ── User Card ─────────────────────────────────────────────── */}
      <div className="px-3 py-3" style={{ borderBottom: '1px solid var(--card-border)' }}>
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #6366f1, #818cf8)' }}
          >
            {initials}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-text-main truncate">{user?.name ?? 'Scholar'}</div>
            <div className="text-xs text-text-muted/50">Study Coach</div>
          </div>
        </div>
      </div>

      {/* ── SUBJECTS ─────────────────────────────────────────────── */}
      <SectionLabel action={
        <button onClick={createTopLevelFolder} className="text-text-muted/40 hover:text-primary transition-colors" title="New folder">
          <span className="material-symbols-outlined" style={{ fontSize: 15 }}>create_new_folder</span>
        </button>
      }>
        Subjects
      </SectionLabel>

      <div className="px-1">
        {Object.keys(tree).length === 0 && (
          <div className="px-3 py-2 text-xs text-text-muted/40 italic">No documents yet</div>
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
            onOpenViewer={openViewer}
          />
        ))}
      </div>

      {/* ── NAVIGATION ───────────────────────────────────────────── */}
      <SectionLabel>Navigation</SectionLabel>
      <div className="px-1">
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
            className="folder-item"
            style={({ isActive }) => isActive
              ? { color: 'var(--primary)', borderLeft: '2px solid var(--primary)', paddingLeft: 10 }
              : { borderLeft: '2px solid transparent', paddingLeft: 10 }
            }
          >
            <span className="material-symbols-outlined text-base">{icon}</span>
            {label}
          </NavLink>
        ))}
      </div>

      {/* ── SESSION MODE FILTERS ─────────────────────────────────── */}
      {mode === 'session' && (
        <>
          {/* Answer Format */}
          <div
            className="flex items-center justify-between px-3 pt-3 pb-1 cursor-pointer select-none"
            style={{ borderTop: '1px solid var(--card-border)' }}
            onClick={() => setOpenFilter((p) => p === 'format' ? null : 'format')}
          >
            <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', opacity: 0.6 }}>
              Answer Format
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-medium" style={{ color: 'var(--primary)', opacity: 0.8 }}>
                {QUESTION_TYPES.find((t) => t.key === questionType)?.label ?? '—'}
              </span>
              <span className="material-symbols-outlined transition-transform" style={{ fontSize: 13, color: 'var(--text-muted)', opacity: 0.5, transform: openFilter === 'format' ? 'rotate(180deg)' : 'none' }}>
                expand_more
              </span>
            </div>
          </div>
          {openFilter === 'format' && (
            <div className="px-1 pb-1">
              {QUESTION_TYPES.map(({ key, label, icon }) => {
                const isActive = questionType === key;
                return (
                  <button
                    key={key}
                    className="folder-item w-full text-left"
                    style={isActive ? {
                      color: 'var(--primary)',
                      background: 'rgba(99,102,241,0.1)',
                      borderLeft: '2px solid var(--primary)',
                      paddingLeft: 'calc(0.75rem - 2px)',
                    } : {
                      borderLeft: '2px solid transparent',
                      paddingLeft: 'calc(0.75rem - 2px)',
                    }}
                    onClick={() => { onQuestionTypeChange && onQuestionTypeChange(key); setOpenFilter(null); }}
                  >
                    <span className="material-symbols-outlined text-base" style={{ color: isActive ? 'var(--primary)' : 'rgba(107,122,153,0.5)' }}>{icon}</span>
                    {label}
                    {isActive && <span className="material-symbols-outlined text-xs ml-auto" style={{ color: 'var(--primary)' }}>check</span>}
                  </button>
                );
              })}
            </div>
          )}

          {/* Question Category */}
          <div
            className="flex items-center justify-between px-3 pt-3 pb-1 cursor-pointer select-none"
            style={{ borderTop: '1px solid var(--card-border)' }}
            onClick={() => setOpenFilter((p) => p === 'category' ? null : 'category')}
          >
            <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', opacity: 0.6 }}>
              Question Category
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-medium" style={{ color: 'var(--primary)', opacity: 0.8 }}>
                {TAC_TYPES.find((t) => t.key === tacType)?.label?.split('—')[0]?.trim() ?? '—'}
              </span>
              <span className="material-symbols-outlined transition-transform" style={{ fontSize: 13, color: 'var(--text-muted)', opacity: 0.5, transform: openFilter === 'category' ? 'rotate(180deg)' : 'none' }}>
                expand_more
              </span>
            </div>
          </div>
          {openFilter === 'category' && (
            <div className="px-1 pb-1">
              {TAC_TYPES.map(({ key, label }) => {
                const isActive = tacType === key;
                const tc = TAC_COLORS[key] || TAC_COLORS.M;
                return (
                  <button
                    key={key}
                    className="folder-item w-full text-left"
                    style={isActive ? {
                      background: tc.bg,
                      borderLeft: `2px solid ${tc.text}`,
                      paddingLeft: 'calc(0.75rem - 2px)',
                    } : {
                      borderLeft: '2px solid transparent',
                      paddingLeft: 'calc(0.75rem - 2px)',
                    }}
                    onClick={() => { onTacChange && onTacChange(key); setOpenFilter(null); }}
                  >
                    <span
                      className="text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-150"
                      style={{ background: tc.bg, color: tc.text, border: `1px solid ${tc.border}`, fontFamily: 'monospace' }}
                    >
                      {key}
                    </span>
                    <span style={{ color: isActive ? tc.text : undefined }}>
                      {label.includes('—') ? label.split('—')[1].trim() : label}
                    </span>
                    {isActive && <span className="material-symbols-outlined text-xs ml-auto" style={{ color: tc.text }}>check</span>}
                  </button>
                );
              })}
            </div>
          )}

          <SectionLabel>Difficulty</SectionLabel>
          <div className="px-3 pb-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold" style={{ color: dColor }}>{difficulty}/5</span>
              {isAdaptive && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] text-primary/60 font-medium">Auto</span>
                  <button onClick={onResetDifficulty} title="Reset to manual" className="text-text-muted/40 hover:text-primary transition-colors">
                    <span className="material-symbols-outlined" style={{ fontSize: 13 }}>restart_alt</span>
                  </button>
                </div>
              )}
            </div>
            <input
              type="range" min="1" max="5" step="1" value={difficulty}
              onChange={(e) => onDifficultyChange && onDifficultyChange(Number(e.target.value))}
              className="w-full diff-slider"
              style={{
                '--diff-fill': `${((difficulty - 1) / 4) * 100}%`,
                '--diff-color': dColor,
              }}
            />
            <div className="flex justify-between text-[9px] text-text-muted/40 mt-1">
              <span>Easy</span><span>Medium</span><span>Hard</span>
            </div>
          </div>
        </>
      )}

      {/* ── SAVED ────────────────────────────────────────────────── */}
      {(savedSessions.length > 0 || reviewDeck.length > 0) && (
        <>
          <SectionLabel>Saved</SectionLabel>
          <div className="px-1">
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
        </>
      )}

      {/* ── PRIORITY REVIEW ──────────────────────────────────────── */}
      {weakConcepts.length > 0 && (
        <>
          <SectionLabel>Priority Review</SectionLabel>
          <div className="px-1">
            {weakConcepts.map((c) => {
              const score = c.avg_score ?? 0;
              const isHigh = score < 40;
              const scoreColor = isHigh ? '#f87171' : '#fbbf24';
              return (
                <button
                  key={c.concept_id ?? c.name}
                  className="folder-item w-full text-left"
                  onClick={() => navigate('/study')}
                >
                  <span className="material-symbols-outlined text-base flex-shrink-0" style={{ color: scoreColor }}>
                    {isHigh ? 'priority_high' : 'arrow_downward'}
                  </span>
                  <span className="truncate flex-1 text-xs text-text-main">{c.name}</span>
                  <span className="text-[10px] font-semibold flex-shrink-0 px-1.5 py-0.5 rounded" style={{ background: `${scoreColor}18`, color: scoreColor }}>
                    {Math.round(score)}%
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* ── Generate Quiz + Theme toggle ─────────────────────────── */}
      <div
        className="mt-auto px-3 py-3 space-y-2"
        style={{ borderTop: '1px solid var(--card-border)' }}
      >
        <button
          className="btn-primary w-full flex items-center justify-center gap-2 text-sm py-2.5"
          onClick={onGenerateQuiz ?? (() => navigate('/study'))}
        >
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
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
      </div>
    </div>

    {/* ── Full-screen document viewer ──────────────────────────── */}
    {viewerDoc && (
      <div className="fixed inset-0 z-50 flex flex-col" style={{ background: 'var(--bg)' }}>
        <div className="flex items-center gap-3 px-4 py-3 flex-shrink-0" style={{ borderBottom: '1px solid var(--card-border)', background: 'var(--card-bg)' }}>
          <span className="material-symbols-outlined text-primary/60" style={{ fontSize: 18 }}>description</span>
          <span className="flex-1 font-medium text-text-main truncate">{viewerDoc.name}</span>
          <button
            onClick={() => { setViewerDoc(null); setViewerUrl(null); }}
            className="text-text-muted/50 hover:text-text-main transition-colors"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>close</span>
          </button>
        </div>
        <div className="flex-1 overflow-hidden">
          {viewerLoading ? (
            <div className="flex items-center justify-center h-full">
              <span className="text-text-muted/50 text-sm">Loading…</span>
            </div>
          ) : viewerUrl ? (
            <iframe src={viewerUrl} className="w-full h-full border-0" title={viewerDoc.name} />
          ) : (
            <div className="flex items-center justify-center h-full">
              <p className="text-text-muted/50 text-sm">File not available — only extracted text was saved for this document.</p>
            </div>
          )}
        </div>
      </div>
    )}
    </>
  );
}
