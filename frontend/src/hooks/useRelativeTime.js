import { useEffect, useState } from 'react';
import { formatRelativeTime } from '../utils/formatUtils';

export function useRelativeTime(dateInput) {
  const [label, setLabel] = useState(() => formatRelativeTime(dateInput));

  useEffect(() => {
    setLabel(formatRelativeTime(dateInput));
    if (!dateInput) return undefined;

    const createdMs = new Date(dateInput).getTime();
    const ageSeconds = (Date.now() - createdMs) / 1000;
    // Only tick frequently for recent posts (< 1 hour old)
    if (ageSeconds > 3600) return undefined;

    const interval = setInterval(() => {
      setLabel(formatRelativeTime(dateInput));
    }, 30_000);

    return () => clearInterval(interval);
  }, [dateInput]);

  return label;
}

