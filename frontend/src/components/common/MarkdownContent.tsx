import { useEffect, useRef, useMemo } from 'react';
import { Box } from '@mui/material';
import { marked } from 'marked';

marked.use({
  gfm: true,
  breaks: true,
});

const EMOJI_RE =
  /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{FE0F}\u{200D}]+/gu;

function stripEmojis(text: string): string {
  // Preserve line breaks/indentation so markdown code fences render correctly.
  return text.replace(EMOJI_RE, '');
}

function renderMarkdown(raw: string): string {
  const cleaned = stripEmojis(raw);
  const result = marked.parse(cleaned);
  if (typeof result === 'string') return result;
  return cleaned;
}

interface MarkdownContentProps {
  content: string;
  className?: string;
}

export default function MarkdownContent({ content, className }: MarkdownContentProps) {
  const ref = useRef<HTMLDivElement>(null);

  const html = useMemo(() => renderMarkdown(content), [content]);

  useEffect(() => {
    if (!ref.current) return;

    ref.current.querySelectorAll('pre').forEach((pre) => {
      if (pre.querySelector('.md-copy-btn')) return;

      const btn = document.createElement('button');
      btn.className = 'md-copy-btn';
      btn.textContent = 'Copy';
      btn.addEventListener('click', () => {
        const code = pre.querySelector('code');
        navigator.clipboard.writeText(code?.textContent || pre.textContent || '');
        btn.textContent = 'Copied!';
        setTimeout(() => {
          btn.textContent = 'Copy';
        }, 2000);
      });

      pre.style.position = 'relative';
      pre.insertBefore(btn, pre.firstChild);
    });
  }, [html]);

  return (
    <Box
      ref={ref}
      className={`md-content ${className || ''}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
