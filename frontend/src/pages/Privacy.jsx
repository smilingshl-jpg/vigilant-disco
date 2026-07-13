import React from 'react';
import { Link } from 'react-router-dom';

const S = ({ title, children }) => (
  <section className="mb-6">
    <h2 className="text-text-main text-base font-semibold mb-2">{title}</h2>
    <div className="text-text-muted text-sm font-body leading-relaxed space-y-2">{children}</div>
  </section>
);

export default function Privacy() {
  return (
    <div className="min-h-screen overflow-y-auto px-4 py-12" style={{ background: 'var(--bg, #0b0d14)' }}>
      <div className="max-w-2xl mx-auto">
        <Link to="/login" className="text-primary text-sm font-body hover:underline">← Back</Link>
        <h1 className="font-display text-3xl font-bold text-text-main mt-4 mb-1">Privacy Policy</h1>
        <p className="text-text-muted/60 text-xs font-body mb-8">Last updated: July 12, 2026</p>

        <S title="What we store">
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Account data</strong> — name, email, and a hashed password (never the password itself).</li>
            <li><strong>Study material</strong> — files you upload, their extracted text, and concept lists.</li>
            <li><strong>Performance data</strong> — questions, answers, scores, skill profile, confidence ratings, bookmarks, skips, and test results.</li>
            <li><strong>Tutor chat history</strong> — your conversations with the AI tutor (you can clear these anytime from the chat page).</li>
            <li><strong>Preferences</strong> — timezone, learning goal, daily target.</li>
          </ul>
        </S>

        <S title="Where AI processing happens">
          <p>
            To generate questions, grades, and explanations, <strong>excerpts of your uploaded notes,
            your answers, and your chat messages are sent to Google's Gemini API</strong> for processing.
            Google's own terms govern that processing. No other advertising or analytics services receive
            your content.
          </p>
        </S>

        <S title="Service providers">
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Supabase</strong> — database and file storage hosting.</li>
            <li><strong>Google Gemini</strong> — AI question generation, grading, explanations, embeddings.</li>
            <li><strong>Resend</strong> — password-reset emails (your email address only).</li>
            <li><strong>Desmos</strong> — the embedded graphing calculator loads from desmos.com when you open it.</li>
          </ul>
        </S>

        <S title="What we don't do">
          <p>Your data is never sold, rented, or used for advertising.</p>
        </S>

        <S title="Cookies & local storage">
          <p>
            The app stores your login token and cached session data in your browser's localStorage —
            no third-party tracking cookies. Signing out clears the token.
          </p>
        </S>

        <S title="Deletion">
          <p>
            You can delete uploaded documents (and their extracted data) anytime from My Files, and clear
            chat history from the chat page. To delete your entire account and all associated data,
            contact the operator.
          </p>
        </S>

        <p className="text-text-muted/50 text-xs font-body mt-8">
          See also the <Link to="/terms" className="text-primary hover:underline">Terms of Service</Link>.
        </p>
      </div>
    </div>
  );
}
