// Safely tokenize text into plain text, URLs, and @mentions without dangerouslySetInnerHTML
const TOKEN_REGEX = /(https?:\/\/[^\s<]+[^\s<.,:;"')\]!?])|(@[a-zA-Z0-9](?:[a-zA-Z0-9_]{1,28}[a-zA-Z0-9])?)/g;

export function tokenizeRichText(text = '') {
  if (!text) return [];
  const tokens = [];
  let lastIndex = 0;

  for (const match of text.matchAll(TOKEN_REGEX)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, start) });
    }
    if (match[1]) {
      tokens.push({ type: 'url', value: match[1], href: match[1] });
    } else if (match[2]) {
      const username = match[2].slice(1).toLowerCase();
      tokens.push({ type: 'mention', value: match[2], username });
    }
    lastIndex = start + match[0].length;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return tokens;
}

