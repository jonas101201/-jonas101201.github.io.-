import { describe, expect, it } from 'vitest';
import { catalog } from '../src/data/catalog';
import { sheetSearchText, studySheets, studyTopics, topicPath, validateStudySheets } from '../src/features/study-sheets/data';

describe('Lernzettel aus den Unterrichtsunterlagen', () => {
  it('verknüpft Lernzettel nur mit belegten Fächern und Lernfeldern', () => {
    const available = new Set(catalog.materials.filter(m => !m.example).map(m => `${m.subjectId}:${m.learningFieldId ?? ''}`));
    expect(studySheets).toHaveLength(10);
    for (const sheet of studySheets) expect(available.has(`${sheet.subjectId}:${sheet.learningFieldId ?? ''}`)).toBe(true);
    expect(studySheets.every(s => s.sections.length >= 4)).toBe(true);
  });
  it('weist fehlende, fremde und fachfremde Unterrichtsquellen zurück', () => {
    for (const ref of ['fehlt', 'bk2-lf1-1-0-zusammenhang-selbstbild-fremdbild']) {
      const changed = structuredClone(studySheets);
      changed[0]!.sections[0]!.materialIds = [ref];
      expect(() => validateStudySheets(changed)).toThrow('Ungültige Lernzettelquelle');
    }
  });
  it('weist doppelte Lernzettel-IDs und beschädigte Tabellen zurück', () => {
    expect(() => validateStudySheets([...studySheets, studySheets[0]])).toThrow('Doppelter Lernzettel');
    const changed = structuredClone(studySheets);
    const table = changed.flatMap(s => s.sections).find(s => s.table)!.table!;
    table.rows[0]!.pop();
    expect(() => validateStudySheets(changed)).toThrow('Ungültige Tabelle');
  });
  it('findet auch Begriffe aus Tabellen und Erklärungen', () => {
    expect(sheetSearchText(studySheets.find(s => s.id === 'bk2-lf2')!)).toContain('reliabilität');
    expect(sheetSearchText(studySheets.find(s => s.id === 'bk1-lf2')!)).toContain('intraindividuelle');
  });
});

// Curriculum regressions identified by the November source audit. These checks
// protect topic coverage; they do not replace a specialist editorial review.
describe('Ausgearbeitete Themen aus dem Quellenabgleich', () => {
  const requiredTopics: [string, string[]][] = [
    ['bk1-lf1', ['hilfen zur erziehung', 'jugendarbeit', 'aufsicht', 'schutzauftrag', 'vertraulichkeit', 'lernkompetenz']],
    ['bk1-lf2', ['irreversibilität', 'lebensalterbezogenheit', 'zentralisation', 'retardation', 'sensible phasen', 'evidenz']],
    ['bk2-lf1', ['selbstkonzept', 'selbstwert', 'selbstverantwortung', 'integrität', 'biografie', 'praxisanleitung', 'fachberatung']],
    ['bk2-lf2', ['erwartungseffekt', 'subjektivismus', 'logischer fehler', 'selbst / fremd', 'gerichtet / ungerichtet', 'lerngemeinschaft']],
    ['bk2-lf3', ['sender-botschaft-empfänger', 'paraverbale', 'aktives zuhören', 'suggestivfragen', 'aufnahmegespräch']],
    ['bk2-lf4', ['untersuchen', 'gleichgewicht', 'wettbewerb', 'schieß-', 'resilienz', 'selbstwirksamkeit', 'inklusion', 'akustik']],
  ];
  it.each(requiredTopics)('%s erhält die zuvor fehlenden Unterrichtsthemen', (id, topics) => {
    const sheet = studySheets.find(s => s.id === id)!;
    const text = sheetSearchText(sheet);
    for (const topic of topics) expect(text, `${id}: ${topic}`).toContain(topic);
    expect(sheet).not.toHaveProperty('review');
    expect(sheet.sections.every(topic => topic.intro && topic.caseStudy.scenario && topic.caseStudy.analysis && topic.caseStudy.action)).toBe(true);
  });
  it('vergleicht alle acht Beobachtungsverfahren mit Zweck und Grenze', () => {
    const sheet = studySheets.find(s => s.id === 'bk2-lf2')!;
    const comparison = sheet.sections.find(s => s.id === 'verfahren')!.table!;
    const procedures = ['Beller', 'Grenzsteine', 'SISMIK', 'SELDAK', 'BaSiK', 'PERIK', 'Bildungs- und Lerngeschichten', 'Leuvener Engagiertheitsskala'];
    expect(comparison.headers).toHaveLength(3);
    expect(comparison.rows).toHaveLength(procedures.length);
    for (const procedure of procedures) {
      const row = comparison.rows.find(r => r[0]!.includes(procedure));
      expect(row, procedure).toBeDefined();
      expect(row!.slice(1).every(cell => cell.trim().length > 0)).toBe(true);
    }
  });
  it('erklärt jeden Entwicklungsbereich und jeden Resilienzfaktor einzeln', () => {
    const development = studySheets.find(s => s.id === 'bk1-lf2')!.sections.find(s => s.id === 'entwicklungsbereiche')!;
    const areas = ['Körperliche', 'Motorische', 'Wahrnehmungsentwicklung', 'Kognitive', 'Sprachlich-kommunikative', 'Soziale', 'Emotionale', 'Moralische', 'Sexuelle'];
    expect(development.table!.rows).toHaveLength(9);
    for (const area of areas) expect(development.table!.rows.some(row => row[0]!.startsWith(area) && row[1]!.length > 30), area).toBe(true);
    const resilience = studySheets.find(s => s.id === 'bk2-lf4')!.sections.find(s => s.id === 'resilienz')!;
    for (const factor of ['Selbstwahrnehmung', 'Selbstregulation', 'Selbstwirksamkeit', 'Soziale Kompetenz', 'Aktive Bewältigung', 'Problemlösen']) {
      expect(resilience.table!.rows.some(row => row[0] === factor && row[1]!.length > 30), factor).toBe(true);
    }
  });
  it('erhält die bestehenden Abschnittsziele trotz redaktioneller Erweiterung', () => {
    const originalAnchors: [string, string[]][] = [
      ['bk1-lf1', ['auftrag', 'kompetenzen', 'haltung', 'reflexion']],
      ['bk1-lf2', ['gegenstand', 'prozesse', 'unterschiede', 'faktoren', 'praxis']],
      ['bk2-lf1', ['bilder', 'johari', 'haltung', 'beruf']],
      ['bk2-lf2', ['trennen', 'formen', 'qualitaet', 'verfahren', 'auswertung']],
      ['bk2-lf3', ['grundlagen', 'vorbereiten', 'beschwerden', 'team']],
      ['bk2-lf4', ['spiel', 'formen', 'schemata', 'begleitung', 'raeume', 'besondere-spiele']],
    ];
    for (const [id, anchors] of originalAnchors) {
      const sectionIds = studySheets.find(s => s.id === id)!.sections.map(s => s.id);
      expect(sectionIds).toEqual(expect.arrayContaining(anchors));
    }
  });
});


describe('Eigenständige Unterthemen ohne Check-up', () => {
  it('ordnet jeden Lernzettel genau einem Oberthema und einer eindeutigen Route zu', () => {
    expect(studyTopics).toHaveLength(studySheets.reduce((sum, sheet) => sum + sheet.sections.length, 0));
    expect(new Set(studyTopics.map(t => t.to)).size).toBe(studyTopics.length);
    for (const topic of studyTopics) {
      const parent = studySheets.find(s => s.id === topic.parentId)!;
      expect(parent.sections).toContain(topic.topic);
      expect(topic.to).toBe(topicPath(parent, topic.topic));
      expect(topic.learningFieldId).toBe(parent.learningFieldId);
    }
  });
  it('weist das alte Check-up-Format zurück statt es nur zu verstecken', () => {
    const legacy = studySheets.map(s => ({ ...s, review: [{ question: 'Check-up', answer: 'Antwort' }] }));
    expect(() => validateStudySheets(legacy)).toThrow();
  });
  it('ergänzt die zentralen Beobachtungsbegriffe der PDF-Vorlage', () => {
    const sheet = studySheets.find(s => s.id === 'bk2-lf2')!;
    for (const term of ['operationalisierung', 'indikatoren', 'zeitstichprobe', 'ereignisstichprobe', 'narrative', 'erleben', 'ebene a', 'ebene b', 'ebene c']) {
      expect(sheetSearchText(sheet), term).toContain(term);
    }
  });
});

it('verknüpft den BK1-LF3-Lernzettel mit der neuen Bindungsunterlage', () => {
  expect(catalog.materials.some(m => m.learningFieldId === 'bk1-lf3')).toBe(true);
  expect(studySheets.find(s => s.learningFieldId === 'bk1-lf3')?.sections).toHaveLength(11);
});


describe('BK1 LF3 – vollständige Faktoren ohne Quellenkommentare im Lerntext', () => {
  const sheet = studySheets.find(s => s.id === 'bk1-lf3')!;
  it('unterscheidet sämtliche benannten Belastungskriterien und Ressourcen', () => {
    const risks = sheet.sections.find(s => s.id === 'risikofaktoren')!.table!;
    for (const term of ['Kumulation', 'Dauer', 'Intensität', 'Unterstützung', 'Bewältigungsmöglichkeiten']) {
      expect(risks.rows.some(row => row[0] === term), term).toBe(true);
    }
    const resources = sheet.sections.find(s => s.id === 'schutzfaktoren')!.table!;
    expect(resources.rows.filter(row => row[0] === 'Kind')).toHaveLength(4);
    expect(resources.rows.filter(row => row[0] === 'Bezugspersonen')).toHaveLength(9);
    expect(resources.rows.filter(row => row[0] === 'Sozial und institutionell')).toHaveLength(6);
    for (const row of resources.rows) expect(row[2]!.trim().length).toBeGreaterThan(0);
  });
  it('nennt die vier Merkmale emotionaler Verfügbarkeit ausdrücklich', () => {
    const text = sheetSearchText(sheet);
    for (const term of ['sensitivität', 'strukturierung', 'nicht-intrusivität', 'nicht-feindseligkeit']) expect(text).toContain(term);
  });
  it('formuliert eigenständige Lerntexte ohne Kommentare über die hochgeladene Datei', () => {
    expect(sheetSearchText(sheet)).not.toMatch(/dein(?:e|er|en)? (?:datei|notizen|unterlage)|laut (?:tabelle|notizen)|in der vorlage|das arbeitsblatt|die tabelle nennt/);
  });
});

// New Diehl materials contain concrete risk conditions and named developmental phases.
it('bewahrt konkrete Risiken und die vier benannten Bindungsphasen', () => {
  const sheet = studySheets.find(s => s.id === 'bk1-lf3')!;
  const risks = sheet.sections.find(s => s.id === 'risikofaktoren')!.points!.join(' ').toLowerCase();
  for (const term of ['frühgeburtlichkeit', 'vernachlässigung', 'reizbarkeit', 'armut', 'betreuungspersonen', 'psychische belastungen']) expect(risks).toContain(term);
  const phases = sheet.sections.find(s => s.id === 'bindungsphasen')!.table!;
  expect(phases.rows.map(row => row[0])).toEqual(['1. Vorbindungsphase', '2. Beginnende Bindungsphase', '3. Eindeutige Bindung', '4. Reziproke (wechselseitige) Beziehung']);
  expect(phases.rows.slice(1).map(row => row[1])).toEqual(['2–8 Monate', '8 Monate bis 3 Jahre', 'Ab 3 Jahren']);
  expect(sheet.sections.find(s => s.id === 'bindung-exploration')!.points!.join(' ')).toContain('Soziale Rückversicherung');
});

describe('Einzelne Merkmale statt zusammengefasster Sammelbegriffe', () => {
  const topic = (sheetId: string, topicId: string) => studySheets.find(s => s.id === sheetId)!.sections.find(t => t.id === topicId)!;
  it('unterscheidet alle sechs beruflichen Kompetenzbereiche', () => {
    expect(topic('bk1-lf1', 'kompetenzen').table!.rows.map(row => row[0])).toEqual([
      'Fachkompetenz', 'Methodenkompetenz', 'Sozialkompetenz', 'Kommunikative Kompetenz', 'Selbstkompetenz', 'Lernkompetenz',
    ]);
  });
  it('erklärt alle sieben Spielschemata und alle sechs Spielmerkmale', () => {
    const schemas = topic('bk2-lf4', 'schemata').table!.rows;
    expect(schemas).toHaveLength(7);
    for (const name of ['Verbergen', 'Fallenlassen', 'Transportieren', 'Verbinden', 'Ordnen', 'Untersuchen', 'Balance und Gleichgewicht']) {
      expect(schemas.some(row => row[0] === name && row[1]!.length > 20), name).toBe(true);
    }
    const play = topic('bk2-lf4', 'spiel');
    expect(play.table!.rows).toHaveLength(6);
    expect(play.table!.rows.find(row => row[0] === 'Als-ob-Realität')![1]).toContain('nicht für alle Spiele');
  });
  it('bewahrt die sechs Beispiele sensibler Phasen mit individuellen Grenzen', () => {
    const phases = topic('bk1-lf2', 'praxis');
    expect(phases.table!.rows.map(row => row[0])).toEqual([
      'Reinlichkeitserziehung', 'Autonomie und Selbstständigkeit', 'Sexualität und Rollenerleben',
      'Motorische Entwicklung', 'Emotionale Regulation und Stressverarbeitung', 'Sprachentwicklung',
    ]);
    expect(phases.points!.join(' ')).toContain('keine vorhersagbaren individuellen Fristen');
    expect(phases.table!.rows.at(-1)![2]).toContain('Späteres Lernen bleibt möglich');
  });
  it('unterscheidet sieben Gesprächsarten und fünf Lerndispositionen', () => {
    expect(topic('bk2-lf3', 'gespraechsarten').table!.rows.map(row => row[0])).toEqual([
      'Tür-und-Angel-Gespräch', 'Aufnahmegespräch', 'Entwicklungsgespräch', 'Beratungsgespräch',
      'Informationsgespräch', 'Beschwerdegespräch', 'Konfliktgespräch',
    ]);
    expect(topic('bk2-lf2', 'lerngeschichten').table!.rows.map(row => row[0])).toEqual([
      'Interessiert sein', 'Engagiert sein', 'Bei Herausforderungen standhalten',
      'Sich ausdrücken und mitteilen', 'An einer Lerngemeinschaft mitwirken und Verantwortung übernehmen',
    ]);
  });
  it('ordnet die vier beruflichen Profile ihren tatsächlichen Aufgaben zu', () => {
    const rows = topic('bk2-lf1', 'berufswege').table!.rows;
    for (const [profile, task] of [
      ['Fachliche Spezialisierung', 'Ein Thema'],
      ['Praxisanleitung', 'Lernende begleiten'],
      ['Fachberatung oder systemische Beratung', 'Qualitätsfragen'],
      ['Leitung', 'Personal'],
    ]) {
      expect(rows.find(row => row[0] === profile)?.[1], profile).toContain(task);
    }
  });
});

it('integriert Sozialkunde LG 1 vollständig mit echten Quellen und Quiz', () => {
  const sheet = studySheets.find(s => s.id === 'sozialkunde-lg1')!;
  expect(sheet.subjectId).toBe('sozialkunde');
  expect(sheet.sections).toHaveLength(7);
  expect(sheet.sections.map(s => s.id)).toEqual(['gesellschaftlicher-wandel', 'industrialisierung', 'wissensgesellschaft', 'industrie-4-0', 'individualisierung', 'arbeitswelt', 'kompetenzen']);
  const quiz = catalog.quizzes.find(q => q.id === 'sozialkunde-lg1-quiz')!;
  expect(quiz.questions).toHaveLength(20);
  expect(quiz.subjectId).toBe(sheet.subjectId);
  expect(quiz.materialIds).toEqual(['sozialkunde-lg1-textfassung']);
  expect(sheet.sections.every(section => section.materialIds.includes('sozialkunde-lg1-textfassung'))).toBe(true);
});
