import React, { useEffect, useRef, useState } from 'react';

// V3 #3 — Desmos graphing calculator in a slide-over panel.
// Script is loaded on first open only (no npm dep, main bundle unchanged).
// Uses Desmos's public demo API key — replace with a production key via
// VITE_DESMOS_API_KEY if the app is ever deployed commercially.
const DESMOS_KEY = import.meta.env.VITE_DESMOS_API_KEY || 'dcb31709b452b1cf9dc26972add0fda6';
const DESMOS_SRC = `https://www.desmos.com/api/v1.11/calculator.js?apiKey=${DESMOS_KEY}`;

let desmosLoader = null;
function loadDesmos() {
  if (window.Desmos) return Promise.resolve();
  if (!desmosLoader) {
    desmosLoader = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = DESMOS_SRC;
      s.async = true;
      s.onload = resolve;
      s.onerror = () => { desmosLoader = null; reject(new Error('Failed to load Desmos')); };
      document.head.appendChild(s);
    });
  }
  return desmosLoader;
}

export default function GraphingCalculator({ onClose, initialExpression }) {
  const holder = useRef(null);
  const calcRef = useRef(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    loadDesmos()
      .then(() => {
        if (cancelled || !holder.current) return;
        calcRef.current = window.Desmos.GraphingCalculator(holder.current, {
          expressions: true,
          keypad: true,
          settingsMenu: false,
        });
        if (initialExpression) {
          calcRef.current.setExpression({ id: 'q', latex: initialExpression });
        }
      })
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
      calcRef.current?.destroy();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4" style={{ background: 'var(--overlay)', backdropFilter: 'blur(6px)' }}>
      <div className="panel w-full max-w-3xl animate-scale-in overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b" style={{ borderColor: 'var(--card-border)' }}>
          <h2 className="font-display text-lg font-bold text-text-main">Graphing Calculator</h2>
          <button className="text-text-muted/50 hover:text-text-main transition-colors" onClick={onClose}>
            <span className="material-symbols-outlined text-xl leading-none">close</span>
          </button>
        </div>
        {error ? (
          <p className="text-red-400 text-sm font-body p-6">{error} — check your internet connection.</p>
        ) : (
          <div ref={holder} style={{ width: '100%', height: 'min(60vh, 480px)' }} />
        )}
      </div>
    </div>
  );
}
