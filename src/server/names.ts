import { randomInt } from 'node:crypto';
import { CODE_ALPHABET, CODE_LENGTH, NAME_MAX } from '../shared/constants.ts';

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });

/** Trim a name to something safe to show: no control or invisible characters. */
export function cleanName(raw: string): string {
  const s = raw
    .normalize('NFC')
    .replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  const out = [...segmenter.segment(s)]
    .slice(0, NAME_MAX)
    .map((g) => g.segment)
    .join('')
    .trim();
  return out || 'Night Owl';
}

/** Add a number when the name is taken, so the scoreboard is never ambiguous. */
export function uniqueName(name: string, taken: Iterable<string>): string {
  const used = new Set([...taken].map((n) => n.toLowerCase()));
  if (!used.has(name.toLowerCase())) return name;
  for (let i = 2; ; i++) {
    const tail = ` ${i}`;
    const next = [...segmenter.segment(name)]
      .slice(0, NAME_MAX - tail.length)
      .map((g) => g.segment)
      .join('')
      .trim() + tail;
    if (!used.has(next.toLowerCase())) return next;
  }
}

export function makeCode(taken: (code: string) => boolean): string {
  for (;;) {
    let c = '';
    for (let i = 0; i < CODE_LENGTH; i++) c += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
    if (!taken(c)) return c;
  }
}
