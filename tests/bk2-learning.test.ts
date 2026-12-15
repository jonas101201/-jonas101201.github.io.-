import { describe, expect, it } from 'vitest';
import { catalog } from '../src/data/catalog';
import { studySheets } from '../src/features/study-sheets/data';
import { validateCatalog } from '../src/utils/validate';
import { evaluate, isComplete } from '../src/features/quizzes/engine';

describe('BK2 LF1 bis LF4: Unterrichtsquizze und Lernkarten', () => {
  it.each([1, 2, 3, 4])('liefert für LF%i vollständige, belegte Lerninhalte mit auswertbaren Lösungen', lf => {
    const quiz = catalog.quizzes.find(q => q.id === `bk2-lf${lf}-gesamtquiz`)!;
    const set = catalog.flashcardSets.find(s => s.id === `bk2-lf${lf}-lernkarten`)!;
    expect(quiz).toMatchObject({ subjectId: 'bk2', learningFieldId: `bk2-lf${lf}`, example: false });
    expect(set).toMatchObject({ subjectId: 'bk2', learningFieldId: `bk2-lf${lf}`, example: false });
    expect(quiz.questions).toHaveLength(20);
    expect(set.cards).toHaveLength(24);
    expect(new Set(quiz.questions.map(q => q.type)).size).toBe(4);
    expect(new Set(quiz.questions.map(q => q.prompt)).size).toBe(20);
    expect(new Set(set.cards.map(c => c.front)).size).toBe(24);
    const answers = Object.fromEntries(quiz.questions.map(q => {
      const answer = q.type === 'matching' ? Object.fromEntries(q.pairs.map(p => [p.id, p.id])) : q.correctOptionIds;
      expect(isComplete(q, answer)).toBe(true);
      expect(q.explanation.length).toBeGreaterThan(50);
      return [q.id, answer];
    }));
    expect(evaluate(quiz.questions, answers)).toMatchObject({ score: 20, total: 20, wrongQuestionIds: [] });
    for (const item of [...quiz.questions, ...set.cards]) {
      expect(item.materialIds?.length).toBeGreaterThan(0);
      for (const id of item.materialIds!) expect(catalog.materials.find(m => m.id === id)).toMatchObject({ subjectId: 'bk2', learningFieldId: `bk2-lf${lf}`, example: false });
    }
    expect(new Set(quiz.materialIds)).toEqual(new Set([...quiz.questions, ...set.cards].flatMap(i => i.materialIds!)));
  });
  it('übernimmt alle 20 neuen PDFs mit Integritätsmetadaten', () => {
    const files = catalog.materials.filter(m => ['bk2-lf2', 'bk2-lf3'].includes(m.learningFieldId ?? '') && !m.example);
    expect(files.filter(m => m.learningFieldId === 'bk2-lf2')).toHaveLength(19);
    expect(files.filter(m => m.learningFieldId === 'bk2-lf3')).toHaveLength(1);
    expect(files.reduce((sum, m) => sum + m.pageCount!, 0)).toBe(195);
    for (const m of files) {
      expect(m.originalFilename).toMatch(/^BK2 .*\.pdf$/);
      expect(m.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(m.sizeBytes).toBeGreaterThan(0);
    }
  });
  it('verhindert unbekannte Unterrichtsquellen', () => {
    const invalid = structuredClone(catalog);
    invalid.quizzes.find(q => q.id === 'bk2-lf1-gesamtquiz')!.questions[0]!.materialIds = ['gibt-es-nicht'];
    expect(() => validateCatalog(invalid)).toThrow('Ungültige Unterrichtsquelle');
  });
  it('verhindert Quellen aus einem anderen Lernfeld', () => {
    const invalid = structuredClone(catalog);
    invalid.flashcardSets.find(s => s.id === 'bk2-lf3-lernkarten')!.cards[0]!.materialIds = [catalog.materials.find(m => m.learningFieldId === 'bk2-lf2')!.id];
    expect(() => validateCatalog(invalid)).toThrow('Ungültige Unterrichtsquelle');
  });
});

it('deckt im GLN-Finale jedes der 13 BK2-LF4-Kriterien mit einer belegten Aufgabe ab', () => {
  const quiz = catalog.quizzes.find(item => item.id === 'bk2-lf4-gln-finalquiz')!;
  const sheet = studySheets.find(item => item.id === 'bk2-lf4')!;
  expect(quiz).toMatchObject({ subjectId: 'bk2', learningFieldId: 'bk2-lf4', example: false });
  expect(quiz.questions).toHaveLength(13);
  const answers = Object.fromEntries(quiz.questions.map((question, index) => {
    const goal = sheet.objectives![index]!;
    expect(question.id).toBe(`gln-${String(index + 1).padStart(2, '0')}-${goal.topicId}`);
    expect(question.materialIds).toEqual(sheet.sections.find(section => section.id === goal.topicId)?.materialIds);
    expect(question.explanation.length).toBeGreaterThan(60);
    if (question.type === 'matching') return [question.id, Object.fromEntries(question.pairs.map(pair => [pair.id, pair.id]))];
    expect(question.type).toBe('multiple');
    expect(question.correctOptionIds.length).toBeGreaterThan(1);
    return [question.id, question.correctOptionIds];
  }));
  expect(evaluate(quiz.questions, answers)).toMatchObject({ score: 13, total: 13, wrongQuestionIds: [] });
  const first = quiz.questions[0]!;
  expect(evaluate(quiz.questions, { ...answers, [first.id]: ['a1'] })).toMatchObject({ score: 12, wrongQuestionIds: [first.id] });
});

describe('BK2 LF5 · Gruppenpädagogik', () => {
  const field = 'bk2-lf5';
  const quizzes = catalog.quizzes.filter(q => q.learningFieldId === field);
  const sources = catalog.materials.filter(m => m.learningFieldId === field).map(m => m.id);
  it('verknüpft die vier Lernziele, fünf Unterrichtsblätter und 38 Lernkarten', () => {
    const sheet = studySheets.find(s => s.id === field)!;
    expect(sheet.objectives?.map(o => o.topicId)).toEqual(['merkmale', 'funktionen', 'arten', 'phasen']);
    expect(sources).toHaveLength(5);
    expect(new Set(sheet.sections.flatMap(s => s.materialIds))).toEqual(new Set(sources));
    const cards = catalog.flashcardSets.find(s => s.learningFieldId === field)!.cards;
    expect(new Set(cards.map(c => c.front)).size).toBe(38);
    expect(new Set(cards.flatMap(c => c.materialIds!))).toEqual(new Set(sources));
  });
  it('deckt in allen drei Stufen sämtliche Quellen und Phasen mit auswertbaren Fragen ab', () => {
    expect(quizzes.map(q => q.id)).toEqual(['basis', 'aufbau', 'transfer'].map(id => field + '-gruppen-' + id));
    expect(new Set(quizzes.flatMap(q => q.questions.map(item => item.prompt))).size).toBe(45);
    for (const { questions } of quizzes) {
      expect(new Set(questions.flatMap(q => q.materialIds!))).toEqual(new Set(sources));
      expect(questions.map(q => q.id)).toEqual(expect.arrayContaining(['forming', 'storming', 'norming', 'performing', 'deforming']));
      const answers = Object.fromEntries(questions.map(q => [
        q.id, q.type === 'matching' ? Object.fromEntries(q.pairs.map(p => [p.id, p.id])) : q.correctOptionIds,
      ]));
      expect(evaluate(questions, answers)).toMatchObject({ score: 15, total: 15, wrongQuestionIds: [] });
      expect(evaluate(questions, {}).score).toBe(0);
    }
  });
});
