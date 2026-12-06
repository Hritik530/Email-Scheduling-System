const STARRED_STORAGE_KEY = 'onb_starred_emails';

export function getStarredIds(): Set<string> {
  try {
    const raw = localStorage.getItem(STARRED_STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((v): v is string => typeof v === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function toggleStarredId(id: string): Set<string> {
  const next = getStarredIds();
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  try {
    localStorage.setItem(STARRED_STORAGE_KEY, JSON.stringify(Array.from(next)));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

/**
 * Formats an email address into a clean display label when no explicit name exists,
 * e.g. "john.smith@example.com" -> "John Smith" or keeps raw address if short.
 */
export function formatRecipientLabel(email: string): string {
  const local = email.split('@')[0] ?? email;
  if (/[._-]/.test(local)) {
    return local
      .split(/[._-]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }
  return email;
}

/**
 * Formats scheduled time like "Tue 9:15:12 AM".
 */
export function formatScheduledPillTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' });
  const time = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  return `${weekday} ${time}`;
}

/**
 * Formats detail header time like "Nov 3, 10:23 AM".
 */
export function formatDetailTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Strips HTML tags and collapses whitespace for single-line email list previews.
 */
export function toPlainSnippet(body: string): string {
  const withoutTags = body.replace(/<[^>]*>/g, ' ');
  return withoutTags.replace(/\s+/g, ' ').trim();
}
