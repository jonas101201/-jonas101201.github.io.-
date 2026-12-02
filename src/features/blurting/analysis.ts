import { z } from 'zod';
import type { BlurtingConcept } from './tasks';

export const maxAnswerLength = 50_000;
export const ratings = ['remembered', 'partial', 'missing', 'misunderstood'] as const;
export type Rating = typeof ratings[number];

export function words(text: string): string[] {
  return text.normalize('NFKC').toLocaleLowerCase('de-DE')
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
}

export function matchedKeywords(tokens: readonly string[], concept: Pick<BlurtingConcept, 'keywords'>): string[] {
  return concept.keywords.filter(keyword => {
    const phrase = words(keyword);
    return phrase.length > 0 && tokens.some((_, index) => phrase.every((word, offset) => tokens[index + offset] === word));
  });
}

type TextRange = { start: number; end: number };

type FeedbackConcept = Pick<BlurtingConcept, 'id' | 'keywords'>;
type Check = readonly [label: string, ...formulations: string[]];
type FeedbackRubric = Readonly<Record<string, readonly Check[]>>;

export function localFeedback(answer: string, concepts: readonly FeedbackConcept[], rubric: FeedbackRubric) {
  const tokens = [...answer.matchAll(/[\p{L}\p{M}\p{N}]+/gu)].map(match => ({
    word: words(match[0])[0], start: match.index, end: match.index + match[0].length,
  }));
  const positions = new Map<string, number[]>();
  tokens.forEach(({ word }, i) => {
    if (!word) return;
    const indices = positions.get(word) ?? [];
    indices.push(i);
    positions.set(word, indices);
  });
  const ranges: TextRange[] = [];
  const passages = [...answer.matchAll(/[^\r\n]+?(?:[.!?;](?=\s|$)|(?=[\r\n]|$))/gu)]
    .map(match => ({ start: match.index, end: match.index + match[0].length }));
  function containingPassage(range: TextRange) {
    let low = 0;
    let high = passages.length;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (passages[mid]!.end < range.end) low = mid + 1;
      else high = mid;
    }
    const passage = passages[low];
    return passage && passage.start <= range.start ? passage : undefined;
  }
  const criteria = new Map(concepts.map(concept => {
    const checks = (rubric[concept.id] ?? []).map(([label, ...formulations]) => {
      const hits = new Map<number, TextRange>();
      for (const formulation of formulations) {
        const phrase = words(formulation);
        if (!phrase[0]) continue;
        for (const i of positions.get(phrase[0]) ?? []) {
          if (!phrase.every((word, part) => word === tokens[i + part]?.word &&
            (part === 0 || /^[\p{Zs}\t\p{Pd}]+$/u.test(answer.slice(tokens[i + part - 1]!.end, tokens[i + part]!.start))))) continue;
          const range = { start: tokens[i]!.start, end: tokens[i + phrase.length - 1]!.end };
          if ((hits.get(range.start)?.end ?? -1) < range.end) hits.set(range.start, range);
        }
      }
      const excerpts = new Map<string, { text: string; caution: boolean; short?: true }>();
      for (const range of hits.values()) {
        ranges.push(range);
        const passage = containingPassage(range);
        const start = Math.max(passage?.start ?? range.start, range.start - 75);
        const end = Math.min(passage?.end ?? range.end, range.end + 75);
        const context = answer.slice(start, end).trim();
        const text = (passage && start > passage.start ? '…' : '') + context +
          (passage && end < passage.end ? '…' : '');
        const contextWords = words(context);
        const caution = contextWords.some(word =>
          /^(?:nicht|ohne|weder|statt|kein(?:e|en|em|er|es)?|verhinder(?:n|t|te)|widerspr(?:icht|echen))$/.test(word));
        excerpts.set(text, { text, caution, ...(contextWords.length <= 3 ? { short: true } : {}) });
      }
      const examples = [...excerpts.values()].sort((a, b) => Number(b.caution) - Number(a.caution));
      return { label, examples: examples.slice(0, 2), additional: Math.max(0, examples.length - 2) };
    });
    return [concept.id, checks] as const;
  }));
  ranges.sort((a, b) => a.start - b.start || b.end - a.end);
  const highlights: TextRange[] = [];
  for (const range of ranges) {
    const previous = highlights.at(-1);
    if (previous && range.start < previous.end) previous.end = Math.max(previous.end, range.end);
    else highlights.push(range);
  }
  return { criteria, highlights };
}

export function summarizeRatings(values: readonly Rating[]) {
  const totals: Record<Rating, number> = { remembered: 0, partial: 0, missing: 0, misunderstood: 0 };
  for (const rating of values) totals[rating]++;
  return totals;
}

const draftSchema = z.object({
  version: z.literal(1),
  id: z.uuid(),
  phase: z.enum(['write', 'compare']),
  answer: z.string().max(maxAnswerLength),
  ratings: z.record(z.string().regex(/^[a-z][a-z0-9-]{0,59}$/), z.enum(ratings)),
  showTimer: z.boolean(),
  recallElapsedMs: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).optional(),
  startedAt: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
}).strict();
export type Draft = z.infer<typeof draftSchema>;

export function parseDraft(value: string | null, concepts: readonly Pick<BlurtingConcept, 'id'>[]) {
  if (!value || value.length > 65_536) return null;
  try {
    const draft = draftSchema.safeParse(JSON.parse(value));
    if (!draft.success) return null;
    if (Object.keys(draft.data.ratings).some(id => !concepts.some(concept => concept.id === id))) return null;
    return draft.data;
  } catch {
    return null;
  }
}
