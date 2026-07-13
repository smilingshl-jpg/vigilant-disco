import React, { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import LeftSidebar from '../components/layout/LeftSidebar';
import { aiService } from '../services/aiService';
import LatexText from '../components/ui/LatexText';

const STARTERS = [
  'Explain the difference between mitosis and meiosis',
  'How does Newton\'s third law apply in everyday life?',
  'What is the difference between correlation and causation?',
  'Walk me through how to solve a quadratic equation',
];

export default function Chat() {
  const [searchParams] = useSearchParams();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);
  const didAutoSend = useRef(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Load persisted history (V3 #6), then auto-send ?q= param as first message
  useEffect(() => {
    const q = searchParams.get('q');
    const autoSend = () => {
      if (q && !didAutoSend.current) {
        didAutoSend.current = true;
        send(`Explain "${q}" to me in detail.`);
      }
    };
    aiService.getChatHistory()
      .then((r) => { if (r.messages?.length) setMessages(r.messages.map(({ role, content }) => ({ role, content }))); })
      .catch(() => {})
      .finally(autoSend);
  }, []);

  function handleClear() {
    setMessages([]);
    aiService.clearChatHistory().catch(() => {});
  }

  function handleExport() {
    const md = messages.map((m) => `**${m.role === 'user' ? 'You' : 'Tutor'}:** ${m.content}`).join('\n\n');
    const blob = new Blob([`# Tutor chat — ${new Date().toLocaleString()}\n\n${md}\n`], { type: 'text/markdown' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'tutor-chat.md';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 120) + 'px';
  }, [input]);

  async function send(text) {
    const content = (text || input).trim();
    if (!content || loading) return;
    const userMsg = { role: 'user', content };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);
    try {
      const { reply } = await aiService.chat(nextMessages);
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
    } catch (err) {
      setMessages((prev) => [...prev, {
        role: 'assistant',
        content: 'Sorry, I ran into an error. Please try again.',
      }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <DashboardLayout
      left={<LeftSidebar />}
      center={
        <div className="flex flex-col h-full max-w-2xl mx-auto">

          {/* Header */}
          <div className="px-6 pt-6 pb-4 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.3), rgba(192,193,255,0.15))', border: '1px solid rgba(99,102,241,0.25)' }}
              >
                <span className="material-symbols-outlined text-base text-primary">smart_toy</span>
              </div>
              <div>
                <div className="text-sm font-bold text-text-main">AI Tutor Chat</div>
                <div className="text-[10px] text-text-muted/50">AI-generated — can make mistakes, verify important answers</div>
              </div>
            </div>
            {messages.length > 0 && (
              <div className="flex items-center gap-3">
                <button
                  onClick={handleExport}
                  className="text-xs text-text-muted/40 hover:text-text-muted transition-colors flex items-center gap-1"
                  title="Download chat as Markdown"
                >
                  <span className="material-symbols-outlined text-sm">download</span>
                  Export
                </button>
                <button
                  onClick={handleClear}
                  className="text-xs text-text-muted/40 hover:text-text-muted transition-colors flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-sm">delete_sweep</span>
                  Clear
                </button>
              </div>
            )}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-6 pb-4 space-y-4 min-h-0">

            {/* Empty state */}
            {messages.length === 0 && (
              <div className="pt-6 text-center">
                <span className="material-symbols-outlined text-5xl block mb-3" style={{ color: 'rgba(99,102,241,0.2)' }}>forum</span>
                <p className="text-sm text-text-muted/40 mb-6">Your AI tutor is ready</p>
                <div className="flex flex-col gap-2 max-w-sm mx-auto">
                  {STARTERS.map((q) => (
                    <button
                      key={q}
                      onClick={() => send(q)}
                      className="text-left text-xs px-4 py-3 rounded-xl transition-colors"
                      style={{ background: 'var(--surface-hi)', border: '1px solid var(--card-border)', color: 'var(--text-muted)' }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(99,102,241,0.07)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'var(--surface-hi)'}
                    >
                      <span className="text-primary/50 mr-2">→</span>{q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Message bubbles */}
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {m.role === 'assistant' && (
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-1"
                    style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.2)' }}
                  >
                    <span className="material-symbols-outlined text-xs text-primary">smart_toy</span>
                  </div>
                )}
                <div
                  className="max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed"
                  style={m.role === 'user'
                    ? { background: 'rgba(99,102,241,0.18)', color: '#e2e8f0', borderBottomRightRadius: 4, border: '1px solid rgba(99,102,241,0.2)' }
                    : { background: 'var(--card-hi-bg)', border: '1px solid var(--card-border)', color: 'var(--text-muted)', borderBottomLeftRadius: 4 }
                  }
                >
                  {m.role === 'assistant' ? <LatexText>{m.content}</LatexText> : m.content}
                </div>
              </div>
            ))}

            {/* Typing indicator */}
            {loading && (
              <div className="flex gap-3 justify-start">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-1"
                  style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.2)' }}
                >
                  <span className="material-symbols-outlined text-xs text-primary">smart_toy</span>
                </div>
                <div
                  className="px-4 py-3 rounded-2xl flex items-center gap-2"
                  style={{ background: 'var(--card-hi-bg)', border: '1px solid var(--card-border)', borderBottomLeftRadius: 4 }}
                >
                  <span className="material-symbols-outlined text-sm text-primary/60 animate-spin">progress_activity</span>
                  <span className="text-xs text-text-muted/50">Thinking…</span>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input bar */}
          <div className="px-6 pb-6 flex-shrink-0">
            <div
              className="flex gap-3 items-end"
              style={{ background: 'var(--input-bg)', border: '1px solid var(--card-border)', borderRadius: 16, padding: '10px 14px' }}
            >
              <textarea
                ref={textareaRef}
                className="flex-1 bg-transparent text-sm text-text-main outline-none resize-none leading-relaxed chat-input"
                placeholder="Ask your AI tutor anything…"
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
                }}
              />
              <button
                onClick={() => send()}
                disabled={!input.trim() || loading}
                className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-all disabled:opacity-30"
                style={{ background: 'rgba(99,102,241,0.8)' }}
              >
                <span className="material-symbols-outlined text-sm text-white">send</span>
              </button>
            </div>
            <p className="text-[10px] text-text-muted/25 text-center mt-2">Enter to send · Shift+Enter for new line</p>
          </div>

        </div>
      }
    />
  );
}
