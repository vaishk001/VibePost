import { Link } from 'react-router-dom';
import { tokenizeRichText } from '../../utils/textUtils';

export function RichText({ text = '', className = 'vp-rich-text', stopPropagation = true }) {
  if (!text) return null;
  const tokens = tokenizeRichText(text);

  return (
    <p className={className}>
      {tokens.map((token, idx) => {
        if (token.type === 'url') {
          return (
            <a
              key={idx}
              href={token.href}
              target="_blank"
              rel="noopener noreferrer"
              className="vp-rich-link"
              onClick={stopPropagation ? (e) => e.stopPropagation() : undefined}
            >
              {token.value}
            </a>
          );
        }
        if (token.type === 'mention') {
          return (
            <Link
              key={idx}
              to={`/u/${encodeURIComponent(token.username)}`}
              className="vp-rich-link"
              onClick={stopPropagation ? (e) => e.stopPropagation() : undefined}
            >
              {token.value}
            </Link>
          );
        }
        return <span key={idx}>{token.value}</span>;
      })}
    </p>
  );
}

