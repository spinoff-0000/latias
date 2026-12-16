import { Fragment, type ReactNode } from 'react';

type ContentSegment =
  | { type: 'text'; value: string }
  | { type: 'code'; language: string; value: string };

export function splitFencedCodeBlocks(raw: string): ContentSegment[] {
  const normalized = raw.replace(/\r\n/g, '\n');
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)(?:```|$)/g;
  const segments: ContentSegment[] = [];
  let lastIndex = 0;

  for (const match of normalized.matchAll(fenceRegex)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIndex) {
      segments.push({
        type: 'text',
        value: normalized.slice(lastIndex, matchIndex),
      });
    }
    segments.push({
      type: 'code',
      language: match[1] || 'code',
      value: match[2].replace(/\n$/, ''),
    });
    lastIndex = matchIndex + match[0].length;
  }

  if (lastIndex < normalized.length) {
    segments.push({
      type: 'text',
      value: normalized.slice(lastIndex),
    });
  }

  return segments;
}

/**
 * API 응답 텍스트에서 첫 번째 펜스 코드 블록(또는 지정된 인덱스)을 추출합니다.
 */
export function extractCodeBlock(raw: string, preferLast = false): string | null {
  const codeBlocks = splitFencedCodeBlocks(raw).filter(
    (segment): segment is Extract<ContentSegment, { type: 'code' }> => segment.type === 'code',
  );
  if (codeBlocks.length === 0) return null;
  const target = preferLast ? codeBlocks[codeBlocks.length - 1] : codeBlocks[0];
  return target.value;
}

function renderInlineFormatting(text: string): ReactNode[] {
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  const nodes: ReactNode[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(tokenRegex)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      nodes.push(text.slice(lastIndex, index));
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code key={index} className="inline-code">
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(<strong key={index}>{token.slice(2, -2)}</strong>);
    }
    lastIndex = index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function renderTextBlock(text: string, blockKey: number): ReactNode[] {
  const lines = text.split('\n');
  const elements: ReactNode[] = [];
  let listItems: string[] = [];
  let paragraphLines: string[] = [];

  const flushParagraph = (keySuffix: number) => {
    if (paragraphLines.length === 0) return;
    elements.push(
      <p key={`${blockKey}-p-${keySuffix}`} className="rich-paragraph">
        {paragraphLines.map((line, idx) => (
          <Fragment key={idx}>
            {idx > 0 && <br />}
            {renderInlineFormatting(line)}
          </Fragment>
        ))}
      </p>,
    );
    paragraphLines = [];
  };

  const flushList = (keySuffix: number) => {
    if (listItems.length === 0) return;
    elements.push(
      <ul key={`${blockKey}-ul-${keySuffix}`} className="rich-list">
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInlineFormatting(item)}</li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();

    if (!trimmed) {
      flushParagraph(idx);
      flushList(idx);
      return;
    }

    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      flushParagraph(idx);
      flushList(idx);
      const level = headingMatch[1].length;
      elements.push(
        <h3 key={`${blockKey}-h-${idx}`} className={`rich-heading rich-heading--${level}`}>
          {renderInlineFormatting(headingMatch[2])}
        </h3>,
      );
      return;
    }

    const listMatch = /^(?:[-*]|\d+\.)\s+(.+)$/.exec(trimmed);
    if (listMatch) {
      flushParagraph(idx);
      listItems.push(listMatch[1]);
      return;
    }

    flushList(idx);
    paragraphLines.push(rawLine);
  });

  flushParagraph(lines.length);
  flushList(lines.length + 1);

  return elements;
}

interface FormattedContentProps {
  content: string;
  onApplyCode?: (code: string) => void;
  scrollable?: boolean;
}

export function FormattedContent({
  content,
  onApplyCode,
  scrollable = false,
}: FormattedContentProps) {
  const segments = splitFencedCodeBlocks(content);

  return (
    <div className={scrollable ? 'rich-content rich-content--scrollable' : 'rich-content'}>
      {segments.map((segment, index) => {
        if (segment.type === 'code') {
          return (
            <div key={index} className="code-block">
              <div className="code-block-header">
                <span>{segment.language}</span>
                {onApplyCode && (
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => onApplyCode(segment.value)}
                  >
                    에디터에 적용
                  </button>
                )}
              </div>
              <pre className="code-block-pre">
                <code>{segment.value}</code>
              </pre>
            </div>
          );
        }
        return <Fragment key={index}>{renderTextBlock(segment.value, index)}</Fragment>;
      })}
    </div>
  );
}
