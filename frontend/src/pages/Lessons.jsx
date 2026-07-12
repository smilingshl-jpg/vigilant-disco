import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import PageTransition from '../components/layout/PageTransition';
import { uploadService } from '../services/uploadService';
import { aiService } from '../services/aiService';
import FileViewer from '../components/ui/FileViewer';
import Modal from '../components/ui/Modal';

export default function Lessons() {
  const [activeTab, setActiveTab] = useState('notes');
  const [documents, setDocuments] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedLessonId, setExpandedLessonId] = useState(null);
  const [viewerDoc, setViewerDoc] = useState(null);
  const [viewerUrl, setViewerUrl] = useState(null);
  const [textContent, setTextContent] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const docs = await uploadService.list();
      setDocuments(docs?.documents || []);
    } catch (err) {
      console.error('Failed to load documents:', err);
    }

    try {
      const res = await aiService.getLessons();
      setLessons(res?.lessons || []);
    } catch (err) {
      console.error('Failed to load lessons:', err);
    }

    setLoading(false);
  }

  async function openFile(doc) {
    setViewerDoc({ id: doc.id, name: doc.file_name, fileType: doc.file_type });
    try {
      const result = await uploadService.getSignedUrl(doc.id);
      setViewerUrl(result);
    } catch (err) {
      console.error('Failed to load file:', err);
    }
  }

  function viewText(doc) {
    if (doc.text_content) {
      setTextContent({ name: doc.file_name, content: doc.text_content });
    }
  }

  return (
    <>
    <DashboardLayout
      center={
        <PageTransition>
          <div className="max-w-3xl mx-auto space-y-6 px-8 py-8">
            {/* Header */}
            <div style={{ animation: 'fade-up 0.5s cubic-bezier(0.16,1,0.3,1) both' }}>
              <h1 className="font-display text-4xl font-bold tracking-tight text-text-main mb-2">Lessons & Notes</h1>
              <p className="text-text-muted text-sm font-body">Browse your notes and AI-generated lessons.</p>
            </div>

            {/* Tabs */}
            <div className="flex gap-6 border-b" style={{ borderColor: 'var(--card-border)' }}>
              {[['notes', `My Notes (${documents.length})`], ['lessons', `Saved Lessons (${lessons.length})`]].map(([tab, label]) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`pb-2 text-sm font-medium transition-colors ${
                    activeTab === tab ? 'text-primary border-b-2 border-primary' : 'text-text-muted/60 hover:text-text-main'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {loading && <p className="text-text-muted text-sm">Loading...</p>}

            {!loading && activeTab === 'notes' && (
              <div className="space-y-3">
                {documents.length === 0 ? (
                  <p className="text-text-muted/60 text-sm">No notes uploaded yet</p>
                ) : (
                  documents.map((doc) => (
                    <div key={doc.id} className="p-4 rounded-xl border" style={{ borderColor: 'var(--card-border)', background: 'var(--card-bg)' }}>
                      <p className="font-medium text-text-main text-sm">{doc.file_name}</p>
                      <div className="flex gap-2 mt-2">
                        {doc.text_content && (
                          <button onClick={() => viewText(doc)} className="btn-outline text-xs px-3 py-1">
                            View Text
                          </button>
                        )}
                        <button onClick={() => openFile(doc)} className="btn-primary text-xs px-3 py-1">
                          View File
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {!loading && activeTab === 'lessons' && (
              <div className="space-y-3">
                {lessons.length === 0 ? (
                  <p className="text-text-muted/60 text-sm">No saved lessons yet</p>
                ) : (
                  lessons.map((lesson) => (
                    <div
                      key={lesson.id}
                      className="p-4 rounded-xl border cursor-pointer"
                      style={{ borderColor: 'var(--card-border)', background: 'var(--card-bg)' }}
                      onClick={() => setExpandedLessonId(expandedLessonId === lesson.id ? null : lesson.id)}
                    >
                      <p className="font-medium text-text-main text-sm">{lesson.concept_name}</p>
                      {expandedLessonId === lesson.id && lesson.content && (
                        <div className="mt-3 text-sm text-text-muted space-y-1">
                          {lesson.content.what && <p><strong>What:</strong> {lesson.content.what}</p>}
                          {lesson.content.why && <p><strong>Why:</strong> {lesson.content.why}</p>}
                          {lesson.content.how && <p><strong>How:</strong> {lesson.content.how}</p>}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </PageTransition>
      }
    />

      {viewerDoc && <FileViewer url={viewerUrl} filename={viewerDoc.name} onClose={() => { setViewerDoc(null); setViewerUrl(null); }} />}

      {textContent && (
        <Modal className="max-w-2xl">
          <h2 className="font-bold text-text-main mb-4">{textContent.name}</h2>
          <p className="whitespace-pre-wrap text-sm text-text-muted">{textContent.content}</p>
          <button onClick={() => setTextContent(null)} className="btn-primary mt-4 px-4 py-2 text-sm">
            Close
          </button>
        </Modal>
      )}
    </>
  );
}
