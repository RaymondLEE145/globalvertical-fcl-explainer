import type { ScenarioStep } from './types';

export interface NarrationLine {
  text: string;
  wordCount: number;
  durationSec: number;
  rate: number;
}

const WORDS_PER_SECOND = 2.45;
const MAX_EXTRACTED_WORDS = 44;

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function trimToWords(text: string, maxWords: number): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return text.trim();
  return `${words.slice(0, maxWords).join(' ').replace(/[,;:.!?]+$/, '')}.`;
}

export function extractVoiceLine(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return '';

  const sentences = clean.match(/[^.!?]+[.!?]+(?:\s|$)/g)?.map((sentence) => sentence.trim()).filter(Boolean) ?? [clean];
  let line = '';
  for (const sentence of sentences) {
    const next = line ? `${line} ${sentence}` : sentence;
    if (countWords(next) > MAX_EXTRACTED_WORDS && line) break;
    line = next;
    if (countWords(line) >= 26) break;
  }

  if (!line) line = clean;
  return trimToWords(line, MAX_EXTRACTED_WORDS);
}

export function buildNarration(step: ScenarioStep): NarrationLine {
  const text = step.voiceLine ? step.voiceLine.trim() : extractVoiceLine(step.plainEnglish);
  const wordCount = countWords(text);
  const naturalSeconds = wordCount / WORDS_PER_SECOND + 0.8;
  const durationSec = Math.round(Math.max(6, Math.min(30, naturalSeconds)) * 10) / 10;
  const rate = wordCount > 58 ? 1.12 : wordCount > 48 ? 1.06 : 1;

  return { text, wordCount, durationSec, rate };
}

export function speechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  );
}

const PREFERRED_VOICE_NAMES = [
  'Aria',
  'Jenny',
  'Guy',
  'Sonia',
  'Libby',
  'Ryan',
  'Samantha',
  'Daniel',
  'Karen',
  'Moira',
  'Google US English',
  'Google UK English'
];

export function pickNarrationVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;

  for (const voice of voices) {
    const name = voice.name || '';
    const lang = (voice.lang || '').toLowerCase();
    if (!lang.startsWith('en')) continue;
    let score = 10;
    if (lang.startsWith('en-us')) score += 4;
    else if (lang.startsWith('en-gb') || lang.startsWith('en-au') || lang.startsWith('en-ca')) score += 3;
    if (/natural|neural/i.test(name)) score += 12;
    if (/google/i.test(name)) score += 10;
    if (PREFERRED_VOICE_NAMES.some((preferred) => name.toLowerCase().includes(preferred.toLowerCase()))) score += 6;
    if (/online/i.test(name)) score += 2;
    if (score > bestScore) {
      best = voice;
      bestScore = score;
    }
  }

  return best;
}
