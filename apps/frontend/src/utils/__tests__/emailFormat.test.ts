import { describe, expect, it } from 'vitest';
import {
  formatDetailTimestamp,
  formatRecipientLabel,
  formatScheduledPillTime,
  toPlainSnippet,
} from '../emailFormat';

describe('emailFormat utilities', () => {
  it('formats dotted/underscored email addresses into display names', () => {
    expect(formatRecipientLabel('john.smith@example.com')).toBe('John Smith');
    expect(formatRecipientLabel('sarah_wilson@domain.io')).toBe('Sarah Wilson');
    expect(formatRecipientLabel('support@example.com')).toBe('support@example.com');
  });

  it('strips HTML tags and collapses whitespace for snippets', () => {
    expect(toPlainSnippet('<p>Hello <strong>John</strong>,</p><p>Follow up</p>')).toBe(
      'Hello John , Follow up',
    );
  });

  it('formats scheduled pill and detail timestamps cleanly', () => {
    const iso = '2026-11-03T10:23:00.000Z';
    expect(formatScheduledPillTime(iso)).toMatch(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)\s/);
    expect(formatDetailTimestamp(iso)).toContain('Nov');
  });
});
