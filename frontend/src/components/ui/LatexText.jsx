import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { parseLatex } from '../../utils/latexParser';

export default function LatexText({ children, className = '' }) {
  if (!children) return null;

  const rendered = useMemo(() => {
    return parseLatex(String(children)).map((seg, i) => {
      if (seg.type === 'text') return { key: i, type: 'text', content: seg.content };
      try {
        const html = katex.renderToString(seg.content, {
          displayMode: seg.type === 'block',
          throwOnError: false,
          output: 'html',
        });
        return { key: i, type: seg.type, html };
      } catch {
        return { key: i, type: 'text', content: seg.content };
      }
    });
  }, [children]);

  return (
    <span className={className}>
      {rendered.map((seg) =>
        seg.type === 'text'
          ? <span key={seg.key}>{seg.content}</span>
          : <span
              key={seg.key}
              dangerouslySetInnerHTML={{ __html: seg.html }}
              className={seg.type === 'block' ? 'block my-2 text-center overflow-x-auto' : 'inline'}
            />
      )}
    </span>
  );
}
