const INVALID_FILENAME_CHARS = /[\\/:*?"<>|]/g;

/** Build a safe `.ydk` download name from the deck title (FR-30). */
export function ydkDownloadFilename(deckName: string): string {
  const trimmed = deckName.trim() || 'Untitled deck';
  const sanitized = trimmed
    .replace(INVALID_FILENAME_CHARS, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
  const base = sanitized.length > 0 ? sanitized : 'deck';
  return base.toLowerCase().endsWith('.ydk') ? base : `${base}.ydk`;
}
