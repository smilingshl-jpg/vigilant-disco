import React from 'react';

export default function Modal({ children, className = 'max-w-sm' }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4" style={{ background: 'var(--overlay)', backdropFilter: 'blur(6px)' }}>
      <div className={`panel p-8 w-full animate-scale-in max-h-[80vh] overflow-y-auto ${className}`}>
        {children}
      </div>
    </div>
  );
}
