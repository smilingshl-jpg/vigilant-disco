import React from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { parseLatex } from '../../utils/latexParser';

export default function LatexText({ children, className = '' }) {
  if (!children) return null;
  const segments = parseLatex(String(children));

  return (
    <span className={className}>
      {segments.map((seg, i) => {
        if (seg.type === 'text') return <span key={i}>{seg.content}</span>;
        try {
          const html = katex.renderToString(seg.content, {
            displayMode: seg.type === 'block',
            throwOnError: false,
            output: 'html',
          });
          return (
            <span
              key={i}
              dangerouslySetInnerHTML={{ __html: html }}
              className={seg.type === 'block' ? 'block my-2 text-center overflow-x-auto' : 'inline'}
            />
          );
        } catch {
          return <span key={i}>{seg.content}</span>;
        }
      })}
    </span>
  );
}
