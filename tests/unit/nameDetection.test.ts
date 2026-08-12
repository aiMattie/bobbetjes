import { describe, it, expect } from 'vitest';

// Inline the detection logic for pure testing
function detectBobbetje(
  text: string,
  teamRoster: string[],
): { name: string | null; cleanText: string } {
  const lower = text.toLowerCase();
  // Sort by length descending so "Bobbette" matches before "Bob"
  const sorted = [...teamRoster].sort((a, b) => b.length - a.length);

  for (const name of sorted) {
    if (lower.startsWith(name.toLowerCase())) {
      // Check that the character after the name is a separator or end of string
      const afterName = text[name.length];
      if (!afterName || /[,:\s]/.test(afterName)) {
        const cleanText = text.slice(name.length).replace(/^[,:\s]+/, '').trim();
        return { name, cleanText };
      }
    }
  }
  return { name: null, cleanText: text };
}

const roster = ['Bobbette', 'Daan', 'Dina', 'Tessa', 'Oscar', 'Pieter', 'Max'];

describe('detectBobbetje', () => {
  it('detects name at start with comma', () => {
    const result = detectBobbetje('Daan, kun je de API checken?', roster);
    expect(result.name).toBe('Daan');
    expect(result.cleanText).toBe('kun je de API checken?');
  });

  it('detects name at start with colon', () => {
    const result = detectBobbetje('Tessa: test dit even', roster);
    expect(result.name).toBe('Tessa');
    expect(result.cleanText).toBe('test dit even');
  });

  it('detects name at start with space', () => {
    const result = detectBobbetje('Dina maak een wireframe', roster);
    expect(result.name).toBe('Dina');
    expect(result.cleanText).toBe('maak een wireframe');
  });

  it('is case-insensitive', () => {
    const result = detectBobbetje('daan, fix deze bug', roster);
    expect(result.name).toBe('Daan');
    expect(result.cleanText).toBe('fix deze bug');
  });

  it('returns null when no name matches', () => {
    const result = detectBobbetje('Hoe staat het met het project?', roster);
    expect(result.name).toBeNull();
    expect(result.cleanText).toBe('Hoe staat het met het project?');
  });

  it('does not match name in the middle of text', () => {
    const result = detectBobbetje('Vraag aan Daan of hij dit kan', roster);
    expect(result.name).toBeNull();
  });

  it('does not match partial name (Max vs Maxime)', () => {
    const result = detectBobbetje('Maximaal 5 paginas', roster);
    expect(result.name).toBeNull();
  });

  it('handles name as entire message', () => {
    const result = detectBobbetje('Bobbette', roster);
    expect(result.name).toBe('Bobbette');
    expect(result.cleanText).toBe('');
  });
});
