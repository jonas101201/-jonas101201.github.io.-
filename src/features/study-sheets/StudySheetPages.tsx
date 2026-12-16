import { useListFilters } from '../../hooks/useListFilters';
import { ContextBackLink, ContentRouteLink } from '../../components/ContextLinks';
import { StudySheetSummary } from './StudySheetSummary';
import { translateTree } from '../../i18n/translate';
import { useI18n } from "../../i18n/context";
import { lazy, Suspense } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, BookOpen, Clock3, Printer, Search } from 'lucide-react';
import { catalog, subjectName } from '../../data/catalog';
import { classroom } from '../classroom/config';
import { EmptyState, PageHeading } from '../../components/ui';
import { MaterialSources } from '../../components/MaterialSources';
import { readingMinutes, sheetSearchText, sheetSources, studySheets, topicPath, topicSearchText, type StudyTopic } from './data';
import './compact-study.css';
const GroupReader = lazy(() => import('./GroupReader'));
const MathStudyTopic = lazy(() => import('./MathStudyTopic'));
export function StudySheetList({ subjectId, learningFieldId, embedded = false }: {
    subjectId?: string;
    learningFieldId?: string;
    embedded?: boolean;
}) {
    const { tr, language, count } = useI18n();
    const filters = useListFilters(subjectId, learningFieldId);
    const subject = filters.subject || 'alle';
    const query = embedded ? '' : filters.params.get('q') ?? '';
    const term = query.trim().toLocaleLowerCase('de');
    const availableSubjects = catalog.subjects.filter(s => ['bk1', 'bk2'].includes(s.id) || studySheets.some(sheet => sheet.subjectId === s.id));
    const subjects = availableSubjects.filter(s => (!subjectId || s.id === subjectId) && (subject === 'alle' || s.id === subject));
    const fields = catalog.learningFields.filter(f => subjects.some(s => s.id === f.subjectId) && (!filters.field || f.id === filters.field));
    const scopes = [
        ...fields.flatMap(field => {
            const sheets = studySheets.filter(sheet => sheet.learningFieldId === field.id);
            return (sheets.length ? sheets : [undefined]).map(sheet => ({ subjectId: field.subjectId, field, sheet }));
        }),
        ...studySheets.filter(sheet => !sheet.learningFieldId && !learningFieldId && subjects.some(s => s.id === sheet.subjectId)).map(sheet => ({ subjectId: sheet.subjectId, field: undefined, sheet })),
    ];
    const matches = scopes.filter(({ subjectId: scopeSubject, field, sheet }) =>
        !term || `${tr(subjectName(scopeSubject))} ${field ? `LF ${field.number}` : ''} ${sheet ? `${sheetSearchText(sheet)} ${language === 'de' ? '' : sheetSearchText(translateTree(sheet, language))}` : 'Noch keine Unterlagen'}`.toLocaleLowerCase('de').includes(term)
    );
    return <>
    {!embedded && <PageHeading eyebrow={classroom.name} title={tr("Lernzettel")} description={tr("Oberthemen und einzelne Lernzettel zu jedem Unterthema – mit Erklärungen, Vergleichen, Beispielen und Merksätzen.")}/>}
    {!embedded && <div className="sheet-filters glass"><div className="segmented" aria-label={tr("Fach filtern")}>{['alle', ...availableSubjects.map(s => s.id)].map(id => <button key={id} aria-pressed={subject === id} className={subject === id ? 'active' : ''} onClick={() => filters.setSubject(id === "alle" ? "" : id)}>{id === 'alle' ? tr('Alle') : tr(subjectName(id))}</button>)}</div>{filters.fields.length > 0 && <select aria-label={tr("Lernfeld filtern")} value={filters.field} onChange={event => filters.setField(event.target.value)}><option value="">{tr("Alle Lernfelder")}</option>{filters.fields.map(field => <option key={field.id} value={field.id}>{tr(field.title)}</option>)}</select>}<label className="sheet-search"><Search size={18}/><input aria-label={tr("Lernzettel durchsuchen")} placeholder={tr("Thema oder Begriff suchen …")} value={query} onChange={e => filters.setFilters({ q: e.target.value })}/></label></div>}
    {matches.length === 0 ? <EmptyState title={tr("Keine Lernzettel gefunden")}>{tr("Versuche einen anderen Begriff oder w\u00E4hle ein anderes Fach.")}</EmptyState> : subjects.map(s => {
            const group = matches.filter(f => f.subjectId === s.id).sort((a, b) => (a.field?.number ?? 0) - (b.field?.number ?? 0));
            if (!group.length)
                return null;
            const ready = group.filter(scope => scope.sheet);
            const pending = group.flatMap(scope => !scope.sheet && scope.field ? [scope.field] : []);
            return <section key={s.id} className="sheet-group" aria-label={tr("{0} Lernzettel", [tr(s.title)])}>
        {!learningFieldId && <div className="section-heading"><h2>{tr(s.title)} <span className="muted">· {tr(s.subtitle)}</span></h2><span className="muted">{group.filter(scope => scope.sheet).length}{tr(" verf\u00FCgbar")}</span></div>}
        <div className="sheet-grid">{ready.map(({ field, sheet }) => {
                    const parentMatch = `${tr(subjectName(sheet!.subjectId))} ${field ? `LF ${field.number}` : ''} ${tr(sheet!.title)} ${sheet!.title}`.toLocaleLowerCase('de').includes(term);
                    const topics = sheet!.sections.filter(topic => !term || parentMatch || `${topicSearchText(topic)} ${language === 'de' ? '' : topicSearchText(translateTree(topic, language))}`.includes(term));
                    return <article className={`sheet-card glass ${s.color}`} key={sheet!.id}><div className="sheet-card-top"><span className="sheet-lf">{tr(s.title)}{field && <>{tr(" · LF ")}{field.number}</>}</span><BookOpen size={19}/></div><h3><ContentRouteLink to={`/lernzettel/${sheet!.id}`}>{tr(sheet!.title)}</ContentRouteLink></h3><p>{tr(sheet!.description)}</p>{sheet!.shortVersion && <ContentRouteLink className="text-link sheet-shortcut" to={`/lernzettel/${sheet!.id}?ansicht=kurz`}>{tr("Kurzfassung öffnen")}<ArrowUpRight size={16}/></ContentRouteLink>}<ol className="sheet-topic-links">{topics.map(topic => <li key={topic.id}><ContentRouteLink to={topicPath(sheet!, topic)}>{tr(topic.title)}<ArrowUpRight size={14}/></ContentRouteLink></li>)}</ol><div className="sheet-card-meta"><span>{tr("{0} Unterthemen", [sheet!.sections.length])}</span><ContentRouteLink className="text-link" to={`/lernzettel/${sheet!.id}`}>{tr("Themenübersicht öffnen")}</ContentRouteLink></div></article>;
                })}</div>
        {pending.length > 0 && <details className="sheet-pending-fields" open={learningFieldId ? true : undefined}><summary>{learningFieldId ? tr('Noch kein Lernzettel für dieses Lernfeld') : tr('Weitere Lernfelder ohne Lernzettel: {0}', [count(pending.length, 'fields')])}</summary><div className="sheet-pending-grid">{pending.map(field => <div key={field.id}><strong>{tr(s.title)}{tr(" \u00B7 LF ")}{field.number}</strong><span>{catalog.materials.some(m => m.learningFieldId === field.id && !m.example) ? tr("Noch kein Lernzettel erstellt.") : tr("Noch keine Unterrichtsmaterialien hinterlegt.")}</span></div>)}</div></details>}
      </section>;
        })}
  </>;
}
function CompactTopic({ topic, collection = false }: { topic: StudyTopic; collection?: boolean }) {
    const { tr } = useI18n();
    return <section className="sheet-topic sheet-compact-topic" aria-label={tr(topic.title)}>
      {collection && <h2 className="sheet-topic-title" id={`sheet-${topic.id}`}>{tr(topic.title)}</h2>}
      <p className="sheet-compact-intro">{tr(topic.intro)}</p>
      {topic.table && <div className="sheet-compact-table" role="region" tabIndex={0} aria-label={tr("Tabelle: {0}", [tr(topic.title)])}>
        <table>
          <caption className="sr-only">{tr(topic.title)}</caption>
          <thead><tr>{topic.table.headers.map(header => <th scope="col" key={header}>{tr(header)}</th>)}</tr></thead>
          <tbody>{topic.table.rows.map((row, i) => <tr key={i}>{row.map((cell, index) => index === 0 ? <th scope="row" key={index}>{tr(cell)}</th> : <td key={index}>{tr(cell)}</td>)}</tr>)}</tbody>
        </table>
      </div>}
    </section>;
}
function TopicContent({ topic, collection = false, math = false }: { topic: StudyTopic; collection?: boolean; math?: boolean }) {
    const { tr } = useI18n();
    const Heading = collection ? 'h3' : 'h2';
    if (math) return <Suspense fallback={<p role="status">{tr("Formeln werden geladen …")}</p>}><MathStudyTopic topic={topic} collection={collection}/></Suspense>;
    return <section className="sheet-topic" aria-label={tr(topic.title)}>
      {collection && <h2 className="sheet-topic-title" id={`sheet-${topic.id}`}>{tr(topic.title)}</h2>}
      <aside className="sheet-core glass" aria-label={tr("Kern des Themas")}><strong>{tr("Kern des Themas")}</strong><p>{tr(topic.takeaway)}</p></aside>
      <section className="sheet-section glass"><Heading>{tr("Begriff und Bedeutung")}</Heading><p>{tr(topic.intro)}</p>
        {topic.terms && <dl className="sheet-terms">{topic.terms.map(item => <div key={item.term}><dt>{tr(item.term)}</dt><dd>{tr(item.definition)}</dd></div>)}</dl>}
      </section>
      {topic.table && <section className="sheet-section glass">
        <Heading>{tr("Vergleich und Übersicht")}</Heading>
        <div className="sheet-table-wrap" role="region" tabIndex={0} aria-label={tr("Tabelle: {0}", [tr(topic.title)])}>
          <table role="table">
            <caption className="sr-only">{tr(topic.title)}</caption>
            <thead role="rowgroup"><tr role="row">{topic.table.headers.map(header => <th role="columnheader" scope="col" key={header}>{tr(header)}</th>)}</tr></thead>
            <tbody role="rowgroup">{topic.table.rows.map((row, i) => <tr role="row" key={i}>
              {row.map((cell, index) => index === 0
                ? <th role="rowheader" scope="row" key={index}>{tr(cell)}</th>
                : <td role="cell" key={index}><span className="sheet-cell-label" aria-hidden="true">{tr(topic.table!.headers[index]!)}</span>{tr(cell)}</td>)}
            </tr>)}</tbody>
          </table>
        </div>
      </section>}
      {topic.points && <section className="sheet-section glass"><Heading>{tr("Zusammenhänge und Einordnung")}</Heading><ul className="sheet-points">{topic.points.map(point => <li key={point}>{tr(point)}</li>)}</ul></section>}
      <section className="sheet-section sheet-case glass"><Heading>{math ? tr("Durchgerechnetes Beispiel") : tr("Praxisbeispiel mit Einordnung")}</Heading><p className="eyebrow">{tr(topic.caseStudy.sourceBased ? "Fallbeispiel aus der Unterlage" : "Eigenes Anwendungsbeispiel")}</p><p>{tr(topic.caseStudy.scenario)}</p><dl className="sheet-terms"><div><dt>{math ? tr("Rechenweg") : tr("Einordnen")}</dt><dd>{tr(topic.caseStudy.analysis)}</dd></div><div><dt>{math ? tr("Ergebnis prüfen") : tr("Begründet handeln")}</dt><dd>{tr(topic.caseStudy.action)}</dd></div></dl></section>
      <section className="sheet-section sheet-at-glance glass"><Heading>{tr("Auf einen Blick")}</Heading><dl className="sheet-terms"><div><dt>{tr("Grundgedanke")}</dt><dd>{tr(topic.takeaway)}</dd></div><div><dt>{math ? tr("Rechenkontrolle") : tr("Praxisbezug")}</dt><dd>{tr(topic.caseStudy.action)}</dd></div></dl>{!math && topic.context && <p><strong>{tr(topic.context.title)}</strong> · {tr(topic.context.text)}</p>}<MaterialSources ids={topic.materialIds} title={tr("Grundlagen dieses Lernzettels")}/><div className="sheet-print-sources"><p><strong>{tr("Grundlagen dieses Lernzettels")}</strong></p><ul>{topic.materialIds.map(id => <li key={id}>{tr(catalog.materials.find(m => m.id === id)!.title)}</li>)}</ul></div></section>
    </section>;
}
export function StudySheetPage() {
    const { tr, locale } = useI18n();
    const { id, topicId } = useParams();
    const [params] = useSearchParams();
    const { state } = useLocation();
    const sheet = studySheets.find(s => s.id === id);
    const topic = sheet?.sections.find(s => s.id === topicId);
    if (!sheet || (topicId && !topic))
        return <EmptyState title={tr("Lernzettel nicht gefunden")}><Link className="text-link" to={sheet ? `/lernzettel/${sheet.id}` : '/lernzettel'}>{tr("Zur Themenübersicht")}</Link></EmptyState>;
    const shortVersion = !topic && params.get('ansicht') === 'kurz' ? sheet.shortVersion : undefined;
    const shortMinutes = shortVersion ? Math.max(1, Math.ceil(shortVersion.sections.flatMap(section => [...section.points, ...(section.tables?.flatMap(table => table.rows.flat()) ?? [])]).join(' ').split(/\s+/).length / 180)) : 0;
    const compact = sheet.id === 'sozialkunde-lg1';
    const collection = !topic && (compact || params.get('ansicht') === 'gesamt');
    const backToSheet = Boolean(topic || shortVersion || (collection && !compact));
    const field = catalog.learningFields.find(f => f.id === sheet.learningFieldId);
    const current = topic ? sheet.sections.indexOf(topic) : -1;
    if (['bk2-lf5','bk1-lf3-gln3'].includes(sheet.id) && !collection) {
        return <Suspense fallback={<p role="status">{tr('LernHub wird geladen')}</p>}><GroupReader key={sheet.id} sheet={sheet} current={Math.max(0, current)}/></Suspense>;
    }
    const previous = sheet.sections[current - 1];
    const next = sheet.sections[current + 1];
    return <div className={`study-sheet-page ${collection ? 'sheet-collection' : ''} ${shortVersion ? 'sheet-summary-page' : ''} ${compact ? 'sheet-compact' : ''} ${sheet.subjectId === 'mathematik' && !topic && !collection ? 'math-overview-page' : ''}`}>
      <div className="sheet-toolbar"><ContextBackLink className="back-link" originLabel={tr('Zurück zur vorherigen Übersicht')} to={backToSheet ? `/lernzettel/${sheet.id}` : '/lernzettel'}><ArrowLeft size={16}/>{tr(backToSheet ? "Zur Themenübersicht" : "Alle Lernzettel")}</ContextBackLink>
        {topic || collection || shortVersion ? <button className="button secondary" onClick={() => window.print()}><Printer size={17}/>{tr("Drucken / als PDF speichern")}</button> : <Link state={state} className="button secondary" to={`/lernzettel/${sheet.id}?ansicht=gesamt`}><Printer size={17}/>{tr("Alle Unterthemen zusammen öffnen")}</Link>}
      </div>
      <article className="study-sheet">
        <header className="sheet-heading"><p className="eyebrow">{classroom.name} · {tr(subjectName(sheet.subjectId))}{field && <>{tr(" · LF ")}{field.number}</>}</p>{topic && <Link state={state} className="text-link sheet-parent-link" to={`/lernzettel/${sheet.id}`}>{tr(sheet.title)}</Link>}<h1 id={topic ? `sheet-${topic.id}` : undefined}>{tr(shortVersion?.title ?? topic?.title ?? sheet.title)}</h1><p className="muted">{tr(topic ? "Eigenständiger Lernzettel zum Unterthema" : shortVersion?.description ?? sheet.description)}</p><div className="sheet-meta"><span><Clock3 size={15}/>{shortVersion ? shortMinutes : readingMinutes(topic ?? sheet)}{tr(" Min. Lesezeit")}</span><span>{tr("Stand: ")}{new Date(`${shortVersion?.updatedAt ?? sheet.updatedAt}T12:00:00`).toLocaleDateString(locale)}</span></div><p className="sheet-editorial">{tr("Für eure Klasse zusammengefasst · Grundlage sind die verlinkten Unterrichtsunterlagen.")}</p></header>
        {sheet.shortVersion && <nav className="sheet-version-switch segmented" aria-label={tr("Lernzettel-Version")}><Link state={state} className={!shortVersion ? "active" : undefined} aria-current={!shortVersion ? "page" : undefined} to={`/lernzettel/${sheet.id}`}>{tr("Ausführlicher Lernzettel")}</Link><Link state={state} className={shortVersion ? "active" : undefined} aria-current={shortVersion ? "page" : undefined} to={`/lernzettel/${sheet.id}?ansicht=kurz`}>{tr("Kurzfassung")}</Link></nav>}
        {shortVersion && <StudySheetSummary sheet={sheet}/>}
        {!shortVersion && sheet.objectives && (topic ? sheet.objectives.some(goal => goal.topicId === topic.id) && <aside className="sheet-objectives sheet-section glass"><h2>{tr("Passende Ich-kann-Kriterien")}</h2><ul>{sheet.objectives.filter(goal => goal.topicId === topic.id).map(goal => <li key={goal.label}>{tr(goal.label)}</li>)}</ul></aside> : <section className="sheet-objectives sheet-section glass"><h2>{tr("Ich-kann-Kriterien")}</h2><details open={collection || undefined}><summary>{tr("{0} Kriterien zur Prüfungsvorbereitung", [sheet.objectives.length])}</summary><nav aria-label={tr("Ich-kann-Kriterien")}><ol>{sheet.objectives.map(goal => <li key={goal.label}><Link state={state} to={topicPath(sheet, { id: goal.topicId })}>{tr(goal.label)}</Link></li>)}</ol></nav></details><details><summary>{tr("So beantwortest du die Aufgaben")}</summary><ul>{[tr("Definieren: Den Begriff knapp und fachlich richtig bestimmen."), tr("Beschreiben: Merkmale und Abläufe geordnet wiedergeben."), tr("Erklären: Den Sachverhalt verständlich darstellen und fachliche Zusammenhänge deutlich machen."), tr("Erläutern: Die Erklärung durch passende Beispiele, Belege oder Begründungen veranschaulichen."), tr("Beurteilen oder Stellung nehmen: Kriterien anwenden, Argumente abwägen und ein fachlich begründetes Urteil formulieren.")].map(item => <li key={item}>{item}</li>)}</ul></details></section>)}
        {!topic && !collection && !shortVersion && <nav className={`sheet-topic-directory ${sheet.subjectId === 'mathematik' ? 'math-directory' : ''}`} aria-label={tr("Unterthemen im Überblick")}><h2>{tr("Unterthemen im Überblick")}</h2><p className="muted">{tr("Jedes Unterthema hat einen eigenen Lernzettel mit Erklärung, Beispiel und Zusammenfassung.")}</p><ol>{sheet.sections.map(item => <li key={item.id}><Link state={state} className="sheet-topic-card glass" to={topicPath(sheet, item)}><div><h3>{tr(item.title)}</h3>{sheet.subjectId !== 'mathematik' && <><p>{tr(item.intro)}</p><span className="muted">{readingMinutes(item)}{tr(" Min. Lesezeit")}</span></>}</div><ArrowUpRight size={20}/></Link></li>)}</ol></nav>}
        {topic && (compact ? <CompactTopic topic={topic}/> : <TopicContent topic={topic} math={sheet.subjectId === 'mathematik'}/>)}
        {collection && sheet.sections.map(item => compact ? <CompactTopic key={item.id} topic={item} collection/> : <TopicContent key={item.id} topic={item} collection math={sheet.subjectId === 'mathematik'}/>)}
        {compact && <div className="sheet-compact-sources"><MaterialSources ids={topic?.materialIds ?? sheetSources(sheet)} title={tr("Grundlagen dieses Lernzettels")}/><div className="sheet-print-sources"><p><strong>{tr("Grundlagen dieses Lernzettels")}</strong></p><ul>{(topic?.materialIds ?? sheetSources(sheet)).map(id => <li key={id}>{tr(catalog.materials.find(m => m.id === id)!.title)}</li>)}</ul></div></div>}
      </article>
      {topic && <nav className="sheet-topic-pagination glass" aria-label={tr("Zwischen Unterthemen wechseln")}>
        {previous ? <Link state={state} to={topicPath(sheet, previous)}><span>{tr("Vorheriges Unterthema")}</span>{tr(previous.title)}</Link> : <span/>}
        {next ? <Link state={state} to={topicPath(sheet, next)}><span>{tr("Nächstes Unterthema")}</span>{tr(next.title)}</Link> : <Link state={state} to={`/lernzettel/${sheet.id}`}>{tr("Zur Themenübersicht")}</Link>}
      </nav>}
    </div>;
}
