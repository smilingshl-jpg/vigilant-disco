// Simple wrapper for text content that may contain LaTeX
// Currently renders as plain text — can be extended to support KaTeX/MathJax later
export default function LatexText({ children }) {
  return <span>{children}</span>;
}
