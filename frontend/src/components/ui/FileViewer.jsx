import React, { useState, useEffect } from 'react';

export default function FileViewer({ url, urlData, filename, onClose, onViewText }) {
  // Handle both old (string URL) and new (response object) formats
  const responseObj = (url && typeof url === 'object') ? url : (urlData || { url });
  const signedUrl = responseObj?.url;
  const [loading, setLoading] = useState(!signedUrl);

  useEffect(() => {
    if (signedUrl) setLoading(false);
  }, [signedUrl]);

  if (!signedUrl) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col" style={{ background: 'var(--bg)' }}>
        <div className="flex items-center gap-3 px-4 py-3 flex-shrink-0" style={{ borderBottom: '1px solid var(--card-border)', background: 'var(--card-bg)' }}>
          <span className="material-symbols-outlined text-primary/60" style={{ fontSize: 18 }}>description</span>
          <span className="flex-1 font-medium text-text-main truncate">{filename}</span>
          <button
            onClick={onClose}
            className="text-text-muted/50 hover:text-text-main transition-colors"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>close</span>
          </button>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6">
          <div className="text-center">
            <p className="text-text-muted/50 text-sm mb-2">File not available — only extracted text was saved for this document.</p>
            {onViewText && (
              <button
                onClick={onViewText}
                className="text-primary hover:underline text-sm transition-colors"
              >
                View extracted text →
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const isImage = signedUrl && /\.(png|jpg|jpeg|webp|gif)$/i.test(signedUrl);
  const isPdf = signedUrl && /\.pdf$/i.test(signedUrl);

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: 'var(--bg)' }}>
      {/* Header with close button and download link */}
      <div className="flex items-center gap-3 px-4 py-3 flex-shrink-0" style={{ borderBottom: '1px solid var(--card-border)', background: 'var(--card-bg)' }}>
        <span className="material-symbols-outlined text-primary/60" style={{ fontSize: 18 }}>
          {isPdf ? 'picture_as_pdf' : 'image'}
        </span>
        <span className="flex-1 font-medium text-text-main truncate">{filename}</span>
        {signedUrl && (
          <a
            href={signedUrl}
            download
            target="_blank"
            rel="noopener noreferrer"
            className="text-text-muted/60 hover:text-primary transition-colors flex items-center gap-1 text-xs"
            title="Download file"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>download</span>
            Download
          </a>
        )}
        {signedUrl && isPdf && (
          <a
            href={signedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-text-muted/60 hover:text-primary transition-colors flex items-center gap-1 text-xs ml-2"
            title="Open in new tab"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>open_in_new</span>
            New Tab
          </a>
        )}
        <button
          onClick={onClose}
          className="text-text-muted/50 hover:text-text-main transition-colors ml-2"
        >
          <span className="material-symbols-outlined" style={{ fontSize: 20 }}>close</span>
        </button>
      </div>

      {/* Content area */}
      <div className="flex-1 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <span className="text-text-muted/50 text-sm">Loading…</span>
          </div>
        ) : isImage ? (
          <div className="flex items-center justify-center h-full p-4">
            <img src={signedUrl} alt={filename} className="max-h-full max-w-full object-contain" />
          </div>
        ) : isPdf ? (
          <iframe
            src={signedUrl}
            className="w-full h-full border-0"
            title={filename}
            style={{ background: '#f5f5f5' }}
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <p className="text-text-muted/50 text-sm">Unsupported file type for preview</p>
          </div>
        )}
      </div>
    </div>
  );
}
