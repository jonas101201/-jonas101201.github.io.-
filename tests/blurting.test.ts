import { describe, expect, it } from 'vitest';
import { localFeedback, matchedKeywords, parseDraft, summarizeRatings, words } from '../src/features/blurting/analysis';
import { localRubrics } from '../src/features/blurting/local-rubric';
import { tasks } from '../src/features/blurting/tasks';
import { studyTopics } from '../src/features/study-sheets/data';
import { catalog } from '../src/data/catalog';

describe('Freier Wissensabruf', () => {
  it('matches words and phrases, including umlauts and documented alternatives, without substring matches', () => {
    const concept = { keywords: ['Feinfühligkeit', 'sichere Basis', 'Trost', 'soziale Unterstützung'] };
    expect(matchedKeywords(words('FEINFUEHLIGKEIT und eine sichere Basis; Trostlosigkeit. Soziale Unterstützung.'), concept))
      .toEqual(['Feinfühligkeit','sichere Basis','soziale Unterstützung']);
    expect(matchedKeywords(words('unsichere Basis, Feinfühligkeitsmodell'), concept)).toEqual([]);
  });

  it('marks original text and includes context without grading negation', () => {
    const answer = '🙂 Keine SICHERE BASIS. Trostlosigkeit. Soziale. Unterstützung.';
    const result = localFeedback(answer, [
      { id: 'basis', keywords: ['sichere Basis', 'Basis'] },
      { id: 'trost', keywords: ['Trost'] },
      { id: 'hilfe', keywords: ['soziale Unterstützung'] },
    ], {
      basis: [['Bindung', 'sichere Basis', 'Basis']],
      trost: [['Trost', 'Trost']],
      hilfe: [['Hilfe', 'soziale Unterstützung']],
    });
    expect(result.highlights.map(({ start, end }) => answer.slice(start, end))).toEqual(['SICHERE BASIS']);
    expect(result.criteria.get('basis')?.[0]?.examples).toEqual([{ text: '🙂 Keine SICHERE BASIS.', caution: true, short: true }]);
    expect(result.criteria.get('trost')?.[0]?.examples).toEqual([]);
    expect(result.criteria.get('hilfe')?.[0]?.examples).toEqual([]);
  });

  it('shows contradictions even when the answer also has a related positive statement', () => {
    const task = tasks.find(task => task.id === 'bk2-lf4-spiel')!;
    const answer = 'Beim gemeinsamen Spielen entwickeln Kinder soziale Kompetenzen, indem sie Regeln aushandeln. Kindliches Spielen verhindert die soziale Entwicklung. Wäsche wickeln verbessert die motorische Entwicklung.';
    const result = localFeedback(answer, task.concepts, localRubrics[task.id]!);
    const checks = result.criteria.get('entwicklung')!;
    expect(checks.find(check => check.label === 'Soziales Aushandeln')?.examples).toEqual([
      { text: 'Kindliches Spielen verhindert die soziale Entwicklung.', caution: true },
      { text: 'Beim gemeinsamen Spielen entwickeln Kinder soziale Kompetenzen, indem sie Regeln aushandeln.', caution: false },
    ]);
    expect(checks.find(check => check.label === 'Motorik')?.examples[0]?.text).toContain('Wäsche wickeln');
  });

  it('covers exactly every task and gives a separate check for each authored aspect', () => {
    expect(Object.keys(localRubrics).sort()).toEqual(tasks.map(task => task.id).sort());
    for (const task of tasks) {
      const rubric = localRubrics[task.id]!;
      expect(Object.keys(rubric).sort(), task.id).toEqual(task.concepts.map(concept => concept.id).sort());
      for (const concept of task.concepts) {
        const checks = rubric[concept.id]!;
        expect(checks.length, concept.id).toBeGreaterThanOrEqual(2);
        expect(new Set(checks.map(([label]) => label)).size).toBe(checks.length);
        const answer = checks.map(([, cue]) => cue).join('. ');
        const result = localFeedback(answer, [concept], rubric);
        expect(result.criteria.get(concept.id)?.every(check => check.examples.length > 0),
          task.id + '/' + concept.id).toBe(true);
      }
    }
  });

  it('maps rubrics only to existing source text and real catalog destinations', () => {
    expect(tasks.length).toBeGreaterThan(10);
    expect(new Set(tasks.map(task => task.id)).size).toBe(tasks.length);
    for (const task of tasks) {
      const source = studyTopics.find(topic => topic.to === task.sourcePath);
      expect(source?.subjectId).toBe(task.subjectId);
      expect(source?.learningFieldId).toBe(task.learningFieldId);
      expect(task.related.some(link => link.to === source?.to)).toBe(true);
      for (const concept of task.concepts) expect(source?.topic.points).toContain(concept.explanation);
      for (const link of task.related.filter(link => link.kind === 'Unterrichtsmaterialien')) {
        expect(catalog.materials.some(material => link.to === '/materialien/' + material.id)).toBe(true);
      }
    }
  });

  it('retains all four ratings distinctly and validates saved draft references', () => {
    expect(summarizeRatings(['remembered','partial','missing','misunderstood','partial']))
      .toEqual({ remembered:1, partial:2, missing:1, misunderstood:1 });
    const draft = {
      version: 1, id: 'c176f1dc-7c47-41bc-a949-1c9404b1e318', phase:'compare',
      answer:'Eigene Antwort', ratings:{close:'partial'}, showTimer:false, startedAt:0,
    };
    expect(parseDraft(JSON.stringify(draft), [{ id:'close' }])).toEqual(draft);
    expect(parseDraft(JSON.stringify(draft), [{ id:'different' }])).toBeNull();
    expect(parseDraft(JSON.stringify({ ...draft, version:2 }), [{ id:'close' }])).toBeNull();
  });
});
