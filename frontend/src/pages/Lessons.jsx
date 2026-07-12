import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { uploadService } from '../services/uploadService';
import FileViewer from '../components/ui/FileViewer';
import LatexText from '../components/ui/LatexText';

export default function Lessons() {
  const navigate = useNavigate();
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
      const lessonsRes = await api.get('/ai/lessons');
      setLessons(lessonsRes?.data?.lessons || []);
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

  async function viewText(doc) {
    if (doc.text_content) {
      setTextContent({ name: doc.file_name, content: doc.text_content });
    }
  }

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)' }}>
      <div className="px-6 py-6 border-b" style={{ borderColor: 'var(--card-border)' }}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-text-main mb-2">Lessons & Notes</h1>
            <p className="text-text-muted/70">Browse your notes and AI-generated lessons</p>
          </div>
          <button
            onClick={() => navigate('/')}
            className="text-text-muted/60 hover:text-text-main transition-colors flex items-center gap-2"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>home</span>
            Home
          </button>
        </div>
      </div>

      <div className="px-6 py-4 border-b flex gap-6" style={{ borderColor: 'var(--card-border)' }}>
        <button
          onClick={() => setActiveTab('notes')}
          className={`pb-2 font-medium ${
            activeTab === 'notes' ? 'text-primary border-b-2 border-primary' : 'text-text-muted/60'
          }`}
        >
          My Notes ({documents.length})
        </button>
        <button
          onClick={() => setActiveTab('lessons')}
          className={`pb-2 font-medium ${
            activeTab === 'lessons' ? 'text-primary border-b-2 border-primary' : 'text-text-muted/60'
          }`}
        >
          Saved Lessons ({lessons.length})
        </button>
      </div>

      <div className="px-6 py-8">
        {loading && <p className="text-text-muted">Loading...</p>}

        {!loading && activeTab === 'notes' && (
          <div className="space-y-3">
            {documents.length === 0 ? (
              <p className="text-text-muted/60">No notes uploaded yet</p>
            ) : (
              documents.map((doc) => (
                <div key={doc.id} className="p-3 rounded border" style={{ borderColor: 'var(--card-border)', background: 'var(--card-bg)' }}>
                  <p className="font-medium text-text-main">{doc.file_name}</p>
                  <div className="flex gap-2 mt-2">
                    {doc.text_content && (
                      <button
                        onClick={() => viewText(doc)}
                        className="text-xs px-3 py-1 rounded bg-blue-600"
                      >
                        View Text
                      </button>
                    )}
                    <button
                      onClick={() => openFile(doc)}
                      className="text-xs px-3 py-1 rounded bg-blue-600"
                    >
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
              <p className="text-text-muted/60">No saved lessons yet</p>
            ) : (
              lessons.map((lesson) => (
                <div
                  key={lesson.id}
                  className="p-3 rounded border cursor-pointer"
                  style={{ borderColor: 'var(--card-border)', background: 'var(--card-bg)' }}
                  onClick={() => setExpandedLessonId(expandedLessonId === lesson.id ? null : lesson.id)}
                >
                  <p className="font-medium text-text-main">{lesson.concept_name}</p>
                  {expandedLessonId === lesson.id && lesson.content && (
                    <div className="mt-3 text-sm text-text-muted">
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

      {viewerDoc && <FileViewer url={viewerUrl} filename={viewerDoc.name} onClose={() => setViewerDoc(null)} />}

      {textContent && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
          <div className="bg-white dark:bg-gray-900 rounded p-6 max-w-2xl w-full mx-4 max-h-96 overflow-y-auto">
            <h2 className="font-bold mb-4">{textContent.name}</h2>
            <p className="whitespace-pre-wrap text-sm">{textContent.content}</p>
            <button onClick={() => setTextContent(null)} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
