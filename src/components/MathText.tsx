import React from 'react';
import katex from 'katex';
import type { ReferenceEntry } from '../types/paper';

/**
 * Renders a standalone LaTeX equation via KaTeX without leaking raw $ symbols.
 */
export const LatexEquation: React.FC<{
  latex: string;
  displayMode?: boolean;
  className?: string;
}> = ({ latex, displayMode = false, className }) => {
  const cleaned = latex
    .trim()
    .replace(/^\$\$/, '')
    .replace(/\$\$$/, '')
    .replace(/^\$/, '')
    .replace(/\$$/, '')
    .trim();

  let html = '';
  try {
    html = katex.renderToString(cleaned, {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    });
  } catch {
    html = cleaned;
  }

  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
};

interface RichTextProps {
  text: string;
  className?: string;
  references?: ReferenceEntry[];
}

/**
 * Rich inline text renderer supporting:
 * - Display math: $$...$$
 * - Inline math: $...$
 * - Citations: [@refId] or [@ref1, @ref2]
 * - Bold: **...**
 * - Italic: *...*
 * - Inline code: `...`
 * - Markdown links: [label](url)
 */
export const RichText: React.FC<RichTextProps> = ({ text, className, references = [] }) => {
  if (!text) return null;

  const refIndexMap = new Map<string, { num: number; entry: ReferenceEntry }>();
  references.forEach((entry, idx) => {
    refIndexMap.set(entry.id, { num: idx + 1, entry });
  });

  const nodes: React.ReactNode[] = [];
  const tokenRegex =
    /(\$\$[\s\S]+?\$\$|\$(?!\s)(?:\\.|[^$\\])+?(?<!\s)\$|\[@[a-zA-Z0-9_,-;\s@]+\]|\[[^\]]+\]\(https?:\/\/[^)]+\)|\*\*[^*]+\*\*|\*(?!\s)[^*]+?(?<!\s)\*|`[^`]+`)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const tok = match[0];
    if (tok.startsWith('$$') && tok.endsWith('$$')) {
      nodes.push(
        <LatexEquation key={`dm-${keyIdx++}`} latex={tok.slice(2, -2)} displayMode={true} />
      );
    } else if (tok.startsWith('$') && tok.endsWith('$')) {
      const inner = tok.slice(1, -1);
      if (/^\d[\d,.\s]*$/.test(inner)) {
        nodes.push(tok);
      } else {
        nodes.push(<LatexEquation key={`im-${keyIdx++}`} latex={inner} displayMode={false} />);
      }
    } else if (tok.startsWith('[@') && tok.endsWith(']')) {
      const ids = tok
        .slice(1, -1)
        .split(/[,;]+/)
        .map((s) => s.trim().replace(/^@/, ''))
        .filter(Boolean);
      nodes.push(
        <sup key={`cit-${keyIdx++}`} style={{ marginLeft: 2, marginRight: 2 }}>
          {ids.map((id, i) => {
            const found = refIndexMap.get(id);
            const label = found ? `[${found.num}]` : `[${id}]`;
            const title = found
              ? `${found.entry.authors} (${found.entry.year}) — ${found.entry.title}`
              : id;
            return (
              <React.Fragment key={`${id}-${i}`}>
                <a
                  href={`#ref-${id}`}
                  title={title}
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    color: 'var(--accent-primary)',
                    padding: '0 2px',
                  }}
                >
                  {label}
                </a>
              </React.Fragment>
            );
          })}
        </sup>
      );
    } else if (tok.startsWith('**') && tok.endsWith('**')) {
      nodes.push(
        <strong key={`b-${keyIdx++}`}>
          <RichText text={tok.slice(2, -2)} references={references} />
        </strong>
      );
    } else if (tok.startsWith('*') && tok.endsWith('*')) {
      nodes.push(
        <em key={`em-${keyIdx++}`}>
          <RichText text={tok.slice(1, -1)} references={references} />
        </em>
      );
    } else if (tok.startsWith('`') && tok.endsWith('`')) {
      nodes.push(<code key={`c-${keyIdx++}`}>{tok.slice(1, -1)}</code>);
    } else if (tok.startsWith('[')) {
      const m = /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/.exec(tok);
      if (m) {
        nodes.push(
          <a key={`a-${keyIdx++}`} href={m[2]} target="_blank" rel="noopener noreferrer">
            {m[1]}
          </a>
        );
      } else {
        nodes.push(tok);
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return <span className={className}>{nodes}</span>;
};
