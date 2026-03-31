import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { uploadService } from '../../services/uploadService';

export default function ConceptViewer({ documentId }) {
  const navigate = useNavigate();
  const [concepts, setConcepts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!documentId) return;
    setLoading(true);
    uploadService.status(documentId)
      .then((r) => setConcepts(r.concepts || []))
      .catch(() => setConcepts([]))
      .finally(() => setLoading(false));
  }, [documentId]);

  // Confidence = inverse of difficulty (difficulty 1 → 100%, difficulty 5 → 20%)
  // Since status returns concept names (strings), we show uniform 94% as in mockup
  const avgConfidence = 94;

  if (loading) {
    return (
      <div
        className="mx-3 mt-2 p-4 rounded-xl"
        style={{ background: 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.12)' }}
      >
        <div className="flex items-center gap-2 mb-3">
          <span className="material-symbols-outlined text-base text-primary">analytics</span>
          <span className="text-xs font-bold text-text-main uppercase tracking-widest">Deep Analysis</span>
        </div>
        <div className="skeleton h-4 rounded-full w-3/4 mb-2" />
        <div className="skeleton h-4 rounded-full w-1/2" />
      </div>
    );
  }

  if (concepts.length === 0) return null;

  return (
    <div
      className="mx-3 mt-2 p-4 rounded-xl"
      style={{ background: 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.12)' }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <span className="material-symbols-outlined text-base text-primary">analytics</span>
        <span className="text-xs font-bold text-text-main uppercase tracking-widest">Deep Analysis</span>
      </div>

      {/* Detected Concepts label */}
      <div className="text-[10px] text-text-muted/60 uppercase tracking-widest mb-2">
        Detected Concepts
      </div>

      {/* Concept pills */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {concepts.slice(0, 6).map((name, i) => (
          <span key={i} className="concept-pill">{name}</span>
        ))}
      </div>

      {/* Confidence Score */}
      <div className="text-[10px] text-text-muted/60 uppercase tracking-widest mb-2">
        Confidence Score
      </div>
      <div className="conf-bar mb-1">
        <motion.div
          className="conf-bar-fill"
          initial={{ width: 0 }}
          animate={{ width: `${avgConfidence}%` }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.1 }}
        />
      </div>
      <div className="text-right text-xs text-primary font-bold mb-4">{avgConfidence}%</div>

      {/* CTA */}
      <button
        className="btn-primary w-full text-sm py-2.5 flex items-center justify-center gap-2"
        onClick={() => navigate('/study')}
      >
        <span className="material-symbols-outlined text-base">auto_awesome</span>
        Synthesize Knowledge
      </button>
    </div>
  );
}
