import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { uploadService } from '../../services/uploadService';
import FileViewer from '../ui/FileViewer';

// ── Build recursive folder tree from flat subject paths ───────────────────────
function buildTree(docs) {
  const root = {};
  docs.forEach((doc) => {
    const subject = doc.subject || getFileTypeGroup(doc.file_name);
    const segments = subject.split('/').map((s) => s.trim()).filter(Boolean);
    let node = root;
    segments.forEach((seg, i) => {
      if (!node[seg]) node[seg] = { path: segments.slice(0, i + 1).join('/'), children: {}, docs: [] };
      if (i === segments.length - 1) node[seg].docs.push(doc);
      else node = node[seg].children;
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

function countAllDocs(children) {
  return Object.values(children).reduce((n, c) => n + c.docs.length + countAllDocs(c.children), 0);
}

// ── FolderNode ────────────────────────────────────────────────────────────────
function FolderNode({ name, node, depth = 0, openFolders, toggleFolder, activeUnit, setActiveUnit, onOpenViewer }) {
  const { path, children, docs } = node;
  const isOpen = openFolders[path];
  const indent = depth * 12;

  return (
    <div>
      <div
        className="folder-item"
        style={{ paddingLeft: 8 + indent, cursor: 'pointer' }}
        onClick={() => toggleFolder(path)}
      >
        <span className="material-symbols-outlined text-base text-text-muted/50">
          {isOpen ? 'expand_more' : 'chevron_right'}
        </span>
        <span className="material-symbols-outlined text-base" style={{ color: 'var(--text-muted)' }}>
          {isOpen ? 'folder_open' : 'folder'}
        </span>
        <span className="flex-1 truncate">{name}</span>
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
              activeUnit={activeUnit}
              setActiveUnit={setActiveUnit}
              onOpenViewer={onOpenViewer}
            />
          ))}

          {docs.map((doc) => (
            <div
              key={doc.id}
              className={`unit-item group ${activeUnit === doc.id ? 'active' : ''}`}
              style={{ paddingLeft: 16 + indent, cursor: 'pointer' }}
              onClick={() => { setActiveUnit(doc.id); onOpenViewer(doc); }}
            >
              <span className="material-symbols-outlined text-xs flex-shrink-0">description</span>
              <span className="truncate flex-1">{doc.file_name}</span>
            </div>
          ))}

          {docs.length === 0 && Object.keys(children).length === 0 && (
            <div className="unit-item text-text-muted/25 italic pointer-events-none" style={{ paddingLeft: 16 + indent }}>
              <span className="material-symbols-outlined text-xs">folder_open</span>
              <span>Empty</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Section label ─────────────────────────────────────────────────────────────
function SectionLabel({ children, first = false }) {
  return (
    <div
      className="flex items-center px-3 pb-1"
      style={{
        paddingTop: first ? 8 : 12,
        borderTop: first ? 'none' : '1px solid var(--card-border)',
      }}
    >
      <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', opacity: 0.6 }}>
        {children}
      </span>
    </div>
  );
}

// ── Main LeftSidebar ──────────────────────────────────────────────────────────
export default function LeftSidebar({ onNavigate, onGenerateQuiz }) {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [openFolders, setOpenFolders] = useState({});
  const [activeUnit, setActiveUnit] = useState(null);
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
  }, []);

  function toggleFolder(path) {
    setOpenFolders((prev) => ({ ...prev, [path]: !prev[path] }));
  }

  async function openViewer(doc) {
    setViewerDoc({ id: doc.id, name: doc.file_name, fileType: doc.file_type });
    setViewerUrl(null);
    setViewerLoading(true);
    try {
      const result = await uploadService.getSignedUrl(doc.id);
      setViewerUrl(result.url || null);
    } catch {
      setViewerUrl(null);
    } finally {
      setViewerLoading(false);
    }
  }

  const tree = buildTree(documents);

  return (
    <>
    <div className="flex flex-col h-full overflow-hidden">

      {/* ── Materials ────────────────────────────────────────────── */}
      <SectionLabel first>Materials</SectionLabel>
      <div className="px-1 flex-1 overflow-y-auto">
        {Object.keys(tree).length === 0 ? (
          <div className="px-3 py-2 text-xs text-text-muted/40 italic">No documents yet</div>
        ) : (
          Object.entries(tree).map(([name, node]) => (
            <FolderNode
              key={node.path}
              name={name}
              node={node}
              depth={0}
              openFolders={openFolders}
              toggleFolder={toggleFolder}
              activeUnit={activeUnit}
              setActiveUnit={setActiveUnit}
              onOpenViewer={openViewer}
            />
          ))
        )}
      </div>

      {/* ── Navigation ───────────────────────────────────────────── */}
      <SectionLabel>Navigation</SectionLabel>
      <div className="px-1">
        {[
          { icon: 'space_dashboard', label: 'Dashboard',     to: '/'         },
          { icon: 'layers',          label: 'My Files',      to: '/upload'   },
          { icon: 'quiz',            label: 'Study Session', to: '/study'    },
          { icon: 'timer',           label: 'Test Mode',     to: '/test'     },
          { icon: 'forum',           label: 'AI Chat',       to: '/chat'     },
          { icon: 'psychology',      label: 'Lessons',       to: '/lessons'  },
          { icon: 'bookmark',        label: 'Saved',         to: '/saved'    },
          { icon: 'rate_review',     label: 'Feedback',      to: '/feedback' },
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

      {/* ── Generate Quiz ─────────────────────────────────────────── */}
      <div className="px-3 py-3" style={{ borderTop: '1px solid var(--card-border)' }}>
        <button
          className="btn-primary w-full flex items-center justify-center gap-2 text-sm py-2.5"
          onClick={onGenerateQuiz ?? (() => navigate('/study'))}
        >
          <span className="material-symbols-outlined text-base">auto_awesome</span>
          Generate Quiz
        </button>
      </div>
    </div>

    {/* ── Full-screen document viewer ───────────────────────────── */}
    {viewerDoc && (
      <FileViewer
        url={viewerUrl}
        filename={viewerDoc.name}
        onClose={() => { setViewerDoc(null); setViewerUrl(null); }}
      />
    )}
    </>
  );
}
