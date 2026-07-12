import React, { useState } from 'react';
import Modal from '../ui/Modal';
import LatexText from '../ui/LatexText';

// V3 #4 — Math tools: step-by-step quadratic solver (dependency-free) and
// algebraic simplifier (mathjs, lazy-loaded so the main bundle stays small).

function solveQuadratic(aRaw, bRaw, cRaw) {
  const a = parseFloat(aRaw), b = parseFloat(bRaw), c = parseFloat(cRaw);
  if ([a, b, c].some((v) => Number.isNaN(v))) return { error: 'All three coefficients must be numbers.' };

  const fmt = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 10000) / 10000));

  if (a === 0) {
    if (b === 0) return { error: c === 0 ? 'Every x is a solution (0 = 0).' : `No solution — ${fmt(c)} ≠ 0.` };
    return {
      steps: [
        `\\text{With } a = 0 \\text{ this is linear: } ${fmt(b)}x + ${fmt(c)} = 0`,
        `x = \\frac{-c}{b} = \\frac{${fmt(-c)}}{${fmt(b)}} = ${fmt(-c / b)}`,
      ],
      verdict: `Linear equation — one root: x = ${fmt(-c / b)}`,
    };
  }

  const D = b * b - 4 * a * c;
  const steps = [
    `${fmt(a)}x^2 + ${fmt(b)}x + ${fmt(c)} = 0`,
    `x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}`,
    `\\Delta = b^2 - 4ac = (${fmt(b)})^2 - 4(${fmt(a)})(${fmt(c)}) = ${fmt(D)}`,
  ];

  if (D > 0) {
    const r1 = (-b + Math.sqrt(D)) / (2 * a);
    const r2 = (-b - Math.sqrt(D)) / (2 * a);
    steps.push(`x = \\frac{${fmt(-b)} \\pm \\sqrt{${fmt(D)}}}{${fmt(2 * a)}}`);
    steps.push(`x_1 = ${fmt(r1)}, \\quad x_2 = ${fmt(r2)}`);
    return { steps, verdict: `Δ > 0 — two real roots: x₁ = ${fmt(r1)}, x₂ = ${fmt(r2)}` };
  }
  if (D === 0) {
    const r = -b / (2 * a);
    steps.push(`x = \\frac{${fmt(-b)}}{${fmt(2 * a)}} = ${fmt(r)}`);
    return { steps, verdict: `Δ = 0 — one repeated root: x = ${fmt(r)}` };
  }
  const re = -b / (2 * a);
  const im = Math.sqrt(-D) / (2 * a);
  steps.push(`x = \\frac{${fmt(-b)} \\pm \\sqrt{${fmt(D)}}}{${fmt(2 * a)}} = ${fmt(re)} \\pm ${fmt(Math.abs(im))}i`);
  return { steps, verdict: `Δ < 0 — two complex roots: x = ${fmt(re)} ± ${fmt(Math.abs(im))}i` };
}

export default function MathTools({ onClose }) {
  const [tab, setTab] = useState('quadratic');

  // Quadratic
  const [coeffs, setCoeffs] = useState({ a: '', b: '', c: '' });
  const [quad, setQuad] = useState(null);

  // Simplifier
  const [expr, setExpr] = useState('');
  const [mode, setMode] = useState('simplify');
  const [simp, setSimp] = useState(null);
  const [busy, setBusy] = useState(false);

  async function runSimplify() {
    if (!expr.trim()) return;
    setBusy(true);
    setSimp(null);
    try {
      const math = await import('mathjs');
      const node = math.parse(expr);
      const result = mode === 'expand'
        ? math.simplify(node, [...math.simplify.rules, { l: '(n1+n2)*(n3+n4)', r: 'n1*n3 + n1*n4 + n2*n3 + n2*n4' }])
        : mode === 'rationalize'
          ? math.rationalize(node)
          : math.simplify(node);
      setSimp({ inTex: node.toTex(), outTex: result.toTex(), outText: result.toString() });
    } catch (err) {
      setSimp({ error: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal className="max-w-lg">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-xl font-bold text-text-main">Math Tools</h2>
        <button className="text-text-muted/50 hover:text-text-main transition-colors" onClick={onClose}>
          <span className="material-symbols-outlined text-xl leading-none">close</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 border-b mb-5" style={{ borderColor: 'var(--card-border)' }}>
        {[['quadratic', 'Quadratic solver'], ['simplify', 'Simplifier']].map(([t, label]) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`pb-2 text-sm font-medium transition-colors ${
              tab === t ? 'text-primary border-b-2 border-primary' : 'text-text-muted/60 hover:text-text-main'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'quadratic' && (
        <div className="space-y-4">
          <p className="text-text-muted text-xs font-body">
            <LatexText>{'Solve $ax^2 + bx + c = 0$ with full working.'}</LatexText>
          </p>
          <div className="grid grid-cols-3 gap-3">
            {['a', 'b', 'c'].map((k) => (
              <div key={k}>
                <label className="text-text-muted text-xs font-body block mb-1.5">{k}</label>
                <input
                  className="w-full bg-transparent text-text-main text-sm font-body outline-none border rounded-lg px-3 py-2"
                  style={{ borderColor: 'var(--card-border)' }}
                  value={coeffs[k]}
                  onChange={(e) => setCoeffs({ ...coeffs, [k]: e.target.value })}
                  placeholder={k === 'a' ? '1' : '0'}
                />
              </div>
            ))}
          </div>
          <button className="btn-primary w-full py-2 text-sm" onClick={() => setQuad(solveQuadratic(coeffs.a, coeffs.b, coeffs.c))}>
            Solve
          </button>
          {quad?.error && <p className="text-red-400 text-sm font-body">{quad.error}</p>}
          {quad?.steps && (
            <div className="space-y-2 p-4 rounded-xl" style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)' }}>
              {quad.steps.map((s, i) => (
                <p key={i} className="text-text-main text-sm">
                  <span className="text-text-muted/50 text-xs mr-2">{i + 1}.</span>
                  <LatexText>{`$${s}$`}</LatexText>
                </p>
              ))}
              <p className="text-primary text-sm font-semibold pt-2 border-t" style={{ borderColor: 'var(--card-border)' }}>{quad.verdict}</p>
            </div>
          )}
        </div>
      )}

      {tab === 'simplify' && (
        <div className="space-y-4">
          <p className="text-text-muted text-xs font-body">Simplify, expand, or rationalize an algebraic expression.</p>
          <input
            className="w-full bg-transparent text-text-main text-sm font-body outline-none border rounded-lg px-3 py-2"
            style={{ borderColor: 'var(--card-border)' }}
            placeholder="e.g. (x+2)*(x+3) or 2x/4 + x/2"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && runSimplify()}
          />
          <div className="flex gap-2">
            <select
              className="text-text-main text-sm font-body outline-none border rounded-lg px-3 py-2"
              style={{ borderColor: 'var(--card-border)', background: 'var(--card-bg)' }}
              value={mode}
              onChange={(e) => setMode(e.target.value)}
            >
              <option value="simplify">Simplify</option>
              <option value="expand">Expand</option>
              <option value="rationalize">Rationalize</option>
            </select>
            <button className="btn-primary flex-1 py-2 text-sm" disabled={busy || !expr.trim()} onClick={runSimplify}>
              {busy ? 'Working…' : 'Go'}
            </button>
          </div>
          {simp?.error && <p className="text-red-400 text-sm font-body">Couldn't parse that: {simp.error}</p>}
          {simp?.outTex && (
            <div className="space-y-2 p-4 rounded-xl" style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)' }}>
              <p className="text-text-muted text-sm"><LatexText>{`$${simp.inTex}$`}</LatexText></p>
              <p className="text-text-main text-base"><span className="text-text-muted/50 mr-2">=</span><LatexText>{`$${simp.outTex}$`}</LatexText></p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
