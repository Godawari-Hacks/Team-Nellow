
import React from 'react';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className = '' }) => {
  const renderLine = (line: string, index: number): React.ReactNode => {
    // Headers
    if (line.startsWith('### ')) {
      return <h3 key={index} className="text-base font-semibold text-apple-gray-900 mt-4 mb-2">{parseInline(line.slice(4))}</h3>;
    }
    if (line.startsWith('## ')) {
      return <h2 key={index} className="text-lg font-bold text-apple-gray-900 mt-5 mb-2">{parseInline(line.slice(3))}</h2>;
    }
    if (line.startsWith('# ')) {
      return <h1 key={index} className="text-xl font-bold text-apple-gray-900 mt-5 mb-3">{parseInline(line.slice(2))}</h1>;
    }

    // Horizontal rule
    if (/^[-*_]{3,}$/.test(line.trim())) {
      return <hr key={index} className="my-4 border-apple-gray-200" />;
    }

    // Unordered list item
    if (/^[-*+]\s/.test(line.trim())) {
      const text = line.trim().slice(2);
      return (
        <div key={index} className="flex gap-2 my-1.5">
          <span className="text-apple-gray-400 mt-0.5">•</span>
          <span className="text-apple-gray-700 leading-relaxed flex-1">{parseInline(text)}</span>
        </div>
      );
    }

    // Ordered list item
    const orderedMatch = line.trim().match(/^(\d+)\.\s(.*)$/);
    if (orderedMatch) {
      return (
        <div key={index} className="flex gap-2 my-1.5">
          <span className="text-apple-gray-500 font-medium min-w-[1.5rem]">{orderedMatch[1]}.</span>
          <span className="text-apple-gray-700 leading-relaxed flex-1">{parseInline(orderedMatch[2])}</span>
        </div>
      );
    }

    // Empty line
    if (!line.trim()) {
      return <div key={index} className="h-3" />;
    }

    // Regular paragraph
    return <p key={index} className="text-apple-gray-700 leading-relaxed my-2">{parseInline(line)}</p>;
  };

  const parseInline = (text: string): React.ReactNode => {
    if (!text) return text;

    const elements: React.ReactNode[] = [];
    let remaining = text;
    let keyIndex = 0;

    while (remaining.length > 0) {
      // Bold **text** or __text__
      const boldMatch = remaining.match(/^(.*?)\*\*(.+?)\*\*/);
      const boldMatch2 = remaining.match(/^(.*?)__(.+?)__/);

      // Italic *text* or _text_ (single)
      const italicMatch = remaining.match(/^(.*?)\*([^*]+)\*/);
      const italicMatch2 = remaining.match(/^(.*?)_([^_]+)_/);

      let matched = false;

      // Check for bold first
      if (boldMatch && boldMatch.index === 0) {
        if (boldMatch[1]) {
          elements.push(<span key={keyIndex++}>{boldMatch[1]}</span>);
        }
        elements.push(<strong key={keyIndex++} className="font-semibold text-apple-gray-900">{boldMatch[2]}</strong>);
        remaining = remaining.slice(boldMatch[0].length);
        matched = true;
      } else if (boldMatch2 && boldMatch2.index === 0) {
        if (boldMatch2[1]) {
          elements.push(<span key={keyIndex++}>{boldMatch2[1]}</span>);
        }
        elements.push(<strong key={keyIndex++} className="font-semibold text-apple-gray-900">{boldMatch2[2]}</strong>);
        remaining = remaining.slice(boldMatch2[0].length);
        matched = true;
      }
      // Check for italic
      else if (italicMatch && italicMatch.index === 0 && !remaining.startsWith('**')) {
        if (italicMatch[1]) {
          elements.push(<span key={keyIndex++}>{italicMatch[1]}</span>);
        }
        elements.push(<em key={keyIndex++} className="italic">{italicMatch[2]}</em>);
        remaining = remaining.slice(italicMatch[0].length);
        matched = true;
      } else if (italicMatch2 && italicMatch2.index === 0 && !remaining.startsWith('__')) {
        if (italicMatch2[1]) {
          elements.push(<span key={keyIndex++}>{italicMatch2[1]}</span>);
        }
        elements.push(<em key={keyIndex++} className="italic">{italicMatch2[2]}</em>);
        remaining = remaining.slice(italicMatch2[0].length);
        matched = true;
      }

      // No match found, take one character and continue
      if (!matched) {
        // Find next special character or end
        const nextSpecial = remaining.slice(1).search(/[*_]/);
        if (nextSpecial === -1) {
          elements.push(<span key={keyIndex++}>{remaining}</span>);
          remaining = '';
        } else {
          elements.push(<span key={keyIndex++}>{remaining.slice(0, nextSpecial + 1)}</span>);
          remaining = remaining.slice(nextSpecial + 1);
        }
      }
    }

    return elements.length === 1 ? elements[0] : elements;
  };

  const lines = content.split('\n');

  return (
    <div className={`${className}`}>
      {lines.map((line, index) => renderLine(line, index))}
    </div>
  );
};

export default MarkdownRenderer;
