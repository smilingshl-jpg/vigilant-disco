import React from 'react';
import { Link } from 'react-router-dom';

const S = ({ title, children }) => (
  <section className="mb-6">
    <h2 className="text-text-main text-base font-semibold mb-2">{title}</h2>
    <div className="text-text-muted text-sm font-body leading-relaxed space-y-2">{children}</div>
  </section>
);

export default function Terms() {
  return (
    <div className="min-h-screen overflow-y-auto px-4 py-12" style={{ background: 'var(--bg, #0b0d14)' }}>
      <div className="max-w-2xl mx-auto">
        <Link to="/login" className="text-primary text-sm font-body hover:underline">← Back</Link>
        <h1 className="font-display text-3xl font-bold text-text-main mt-4 mb-1">Terms of Service</h1>
        <p className="text-text-muted/60 text-xs font-body mb-8">Last updated: July 12, 2026</p>

        <S title="1. What Don's Den is">
          <p>
            Don's Den is an AI-powered study tool. It generates practice questions, grades answers,
            and produces explanations from material you upload. It is a <strong>study aid, not a source
            of truth</strong>, and is provided for personal, educational use.
          </p>
        </S>

        <S title="2. AI-generated content — important warning">
          <p>
            Questions, grades, hints, explanations, and tutor chat responses are produced by artificial
            intelligence. <strong>AI output can be wrong, incomplete, or misleading.</strong> Grades and
            scores are estimates, not official assessments. Always verify important material against your
            course resources or instructor before relying on it — especially before an exam.
          </p>
        </S>

        <S title="3. Your account">
          <p>
            You are responsible for keeping your password confidential and for activity under your account.
            Accounts require approval and may be suspended or removed for abuse (including attempts to
            overload, probe, or misuse the service or its AI quota).
          </p>
        </S>

        <S title="4. Your content">
          <p>
            You keep ownership of the notes and files you upload. You grant Don's Den permission to store
            and process them (including sending excerpts to third-party AI providers) solely to provide
            the service to you. Only upload material you have the right to use.
          </p>
        </S>

        <S title="5. Acceptable use">
          <p>
            Don't use the service to violate laws, infringe copyright, attempt to extract other users'
            data, or circumvent rate limits and security controls.
          </p>
        </S>

        <S title="6. No warranty">
          <p>
            The service is provided <em>"as is"</em>, without warranties of any kind. To the maximum
            extent permitted by law, Don's Den and its operator are not liable for any damages arising
            from use of the service, including academic outcomes influenced by AI-generated content.
          </p>
        </S>

        <S title="7. Changes">
          <p>
            These terms may be updated as the service evolves; continued use after an update means you
            accept the revised terms.
          </p>
        </S>

        <p className="text-text-muted/50 text-xs font-body mt-8">
          See also the <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>.
        </p>
      </div>
    </div>
  );
}
