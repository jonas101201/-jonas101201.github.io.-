import { useStudioMotionPaused } from '../progression/studioMotion';
import { CompletionReward } from '../progression/CompletionReward';
import { recordLearningCompletion } from '../progression/completion';
import { ContentRouteLink } from '../../components/ContextLinks';
import { useListFilters } from '../../hooks/useListFilters';
import { changeWithMotion } from '../../utils/motion';
import { LearningSessionHeader } from '../../components/LearningSessionHeader';
import { useI18n } from "../../i18n/context";
import { MaterialSources } from '../../components/MaterialSources';
import { classroom } from '../../features/classroom/config';
import { lazy, Suspense, useRef, useState, useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, CircleCheck, RotateCcw, Sparkles, Trophy, Layers, Gem, Sprout, X, Clock3 } from 'lucide-react';
import { catalog, subjectName, fieldName } from '../../data/catalog';
import { EmptyState, ExampleBadge, PageHeading } from '../../components/ui';
import { useProgress } from '../../hooks/useProgress';
import type { Question, Quiz } from '../../types/content';
import { describeAnswer, evaluate, isComplete, isCorrect, prepareQuestions, shuffle, solution, type Answer } from './engine';
import { useCompanionVisibility } from '../../theme/preferences';
import { useProgressionConsent } from '../progression/useProgressionConsent';
import './quiz.css';

const PersonalPet = lazy(() => import('../study-sheets/ReaderPet'));

function QuizPet() {
    const [visible] = useCompanionVisibility();
    const personal = useProgressionConsent();
    if (!visible) return null;
    const orbit = <span className="quiz-orbit"><img src={import.meta.env.BASE_URL+'worlds/orbit.webp'} alt="Orbit" width="320" height="296"/></span>;
    return <div className="quiz-pet">{personal ? <Suspense fallback={orbit}><PersonalPet/></Suspense> : orbit}</div>;
}

function QuizEmblem({id}: {id:string}) {
    const {tr} = useI18n();
    const [Icon,label,tone] = id.endsWith('gln-finalquiz') ? [Trophy,'GLN','gold'] as const
        : id.endsWith('-transfer') ? [Gem,tr('Schwer'),'violet'] as const
        : id.endsWith('-aufbau') ? [Layers,tr('Mittel'),'blue'] as const
        : id.endsWith('-basis') || id==='bk1-lf3-bindung-quiz' ? [Sprout,tr('Leicht'),'mint'] as const
        : [Sparkles,tr('Quiz'),'blue'] as const;
    return <span className={'quiz-emblem '+tone}><Icon size={18} aria-hidden/>{label}</span>;
}

export function QuizList({ subjectId, learningFieldId, embedded = false }: {
    subjectId?: string;
    learningFieldId?: string;
    embedded?: boolean;
}) {
    const { tr, count } = useI18n();
    const { subject, field, setSubject, setField, fields } = useListFilters(subjectId, learningFieldId);
    const { progress } = useProgress();
    const quizzes = catalog.quizzes.filter(q => (!subject || q.subjectId === subject) && (!field || q.learningFieldId === field));
    return <>{!embedded && <PageHeading eyebrow={classroom.name} title={tr("Quizze")} description={tr("Fragen zu euren Unterrichtsthemen. Mit direktem Feedback oder Auswertung am Ende.")}/>}
    {!embedded && <div className="inline-filters"><select aria-label={tr("Quiz-Fach")} value={subject} onChange={e => setSubject(e.target.value)}><option value="">{tr("Alle F\u00E4cher")}</option>{catalog.subjects.map(s => <option value={s.id} key={s.id}>{tr(s.title)}</option>)}</select><select aria-label={tr("Quiz-Lernfeld")} disabled={!fields.length} value={field} onChange={e => setField(e.target.value)}><option value="">{tr("Alle Lernfelder")}</option>{fields.map(f => <option key={f.id} value={f.id}>{tr(f.title)}</option>)}</select></div>}
    {quizzes.length ? <div className="learning-grid">{quizzes.map(q => { const results = progress.quizResults.filter(r => r.quizId === q.id); const last = results.at(-1); return <article className="learning-card glass" key={q.id}><QuizEmblem id={q.id}/><div className="learning-card-meta">{tr(subjectName(q.subjectId))} · {tr(fieldName(q.learningFieldId))}</div><h2>{tr(q.title)}</h2><p className="muted">{tr(q.description)}</p><div className="tags"><span>{count(q.questions.length, 'questions')}</span><span>{count(new Set(q.questions.map(question => question.type)).size, 'tasks')}</span></div>{q.example && <ExampleBadge />}{last && <p className="result-note">{tr("Letzter Versuch: ")}{Math.round(last.score / last.total * 100)} % · {count(last.total, 'questions')}</p>}<div className="button-row"><ContentRouteLink className="button primary" to={`/quizze/${q.id}?modus=lernen`}>{tr("Lernmodus")}<ArrowRight size={16}/></ContentRouteLink><ContentRouteLink className="button secondary" to={`/quizze/${q.id}?modus=pruefung`}><Clock3 size={16}/>{tr("Pr\u00FCfungsmodus")}</ContentRouteLink></div></article>; })}</div> : <EmptyState title={tr("Keine Quizze vorhanden")}>{tr("F\u00FCr diese Auswahl ist noch kein Quiz hinterlegt.")}</EmptyState>}
  </>;
}
export function QuizPage() {
    const { tr } = useI18n();
    const { id } = useParams();
    const [params] = useSearchParams();
    const quiz = catalog.quizzes.find(q => q.id === id);
    if (!quiz)
        return <EmptyState title={tr("Quiz nicht gefunden")}><Link to="/quizze">{tr("Alle Quizze ansehen")}</Link></EmptyState>;
    const mode = params.get('modus') === 'pruefung' ? 'exam' : 'learn';
    return <QuizSession key={`${id}-${mode}`} quiz={quiz} mode={mode}/>;
}
function QuizSession({ quiz, mode }: {
    quiz: Quiz;
    mode: 'learn' | 'exam';
}) {
    const { tr } = useI18n();
    const paused = useStudioMotionPaused();
    const [questions, setQuestions] = useState(() => prepareQuestions(quiz.questions));
    const [answers, setAnswers] = useState<Record<string, Answer>>({});
    const [index, setIndex] = useState(0);
    const [checked, setChecked] = useState(false);
    const [result, setResult] = useState<ReturnType<typeof evaluate> | null>(null);
    const finished = result !== null;
    const saved = useRef(false);
    const startedAt = useRef(Date.now());
    const [reward, setReward] = useState<{ xp: number; credits: number } | null>(null);
    const roundVersion = useRef(0);
    const pendingNext = useRef(false);
    const focus = useRef<HTMLHeadingElement>(null);
    const { progress, saveQuiz, persistenceEnabled, warning } = useProgress();
    const question = questions[index];
    useEffect(() => { focus.current?.focus({ preventScroll: true }); }, [index, finished]);
    const actions = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (checked) actions.current?.scrollIntoView?.({block:'nearest'});
        else if (focus.current && focus.current.getBoundingClientRect().top < 70)
            focus.current.scrollIntoView?.({block:'start'});
    }, [checked, index, finished]);
    function finish() {
        if (saved.current) return;
        saved.current = true;
        const result = evaluate(questions, answers);
        setResult(result);
        const id = crypto.randomUUID();
        const date = new Date().toISOString();
        saveQuiz({ id, quizId: quiz.id, mode, date, ...result });
        if (questions.length === quiz.questions.length) {
            const version = roundVersion.current;
            void recordLearningCompletion({
                id, at: date, kind: mode === 'exam' ? 'exam' : 'quiz', contentId: quiz.id,
                subjectId: quiz.subjectId, learningFieldId: quiz.learningFieldId,
                attempted: questions.length, total: quiz.questions.length, correct: result.score,
                elapsedMs: Date.now() - startedAt.current,
            }).then(reward => { if (roundVersion.current === version) setReward(reward); });
        }
    }
    function restart(wrongQuestionIds?: string[]) {
        const next = wrongQuestionIds ? questions.filter(q => wrongQuestionIds.includes(q.id)) : quiz.questions;
        setQuestions(prepareQuestions(next));
        setAnswers({});
        setIndex(0);
        setChecked(false);
        setResult(null);
        saved.current = false;
        startedAt.current = Date.now();
        roundVersion.current++;
        setReward(null);
    }
    const previous = progress.quizResults.filter(r => r.quizId === quiz.id && r.mode === mode && r.total === quiz.questions.length);
    const last = previous.at(result ? -2 : -1);
    const sessionHeader = <LearningSessionHeader title={tr(quiz.title)} context={`${tr(subjectName(quiz.subjectId))} / ${tr(fieldName(quiz.learningFieldId))}`} description={mode === 'learn' ? tr('Lernmodus · Direktes Feedback nach jeder Antwort.') : tr('Prüfungsmodus · Die Auswertung erhältst du am Ende.')} backTo={mode === 'exam' ? '/pruefungstraining' : '/quizze'} backLabel={tr(mode === 'exam' ? 'Prüfungstraining' : 'Alle Quizze')} current={finished ? questions.length : index + Number(checked)} total={questions.length} positionLabel={finished ? tr('Quiz abgeschlossen') : tr('Frage {0} von {1}', [index + 1, questions.length])} progressLabel={tr('Quizfortschritt')}>{!finished && <QuizPet/>}{quiz.example && <ExampleBadge/>}</LearningSessionHeader>;
    if (result)
        return <div className="learning-session quiz-live" data-paused={paused}>{sessionHeader}<div className="quiz-result glass"><CompletionReward reward={reward} encouraging={result.score < result.total}/><p className="eyebrow">{tr("DEIN ERGEBNIS")}</p><div className="quiz-meter"><svg viewBox="0 0 120 120" aria-hidden><circle cx="60" cy="60" r="54"/><circle cx="60" cy="60" r="54" pathLength="100" strokeDasharray={result.score/result.total*100+' 100'}/></svg><h2 className="result-percent" tabIndex={-1} ref={focus}>{Math.round(result.score / result.total * 100)}<span> %</span></h2></div>{last && result.total===quiz.questions.length && <p className="result-note">{tr("Letzter Versuch: ")}{last.score} / {last.total}</p>}<h2>{result.score === result.total ? tr('Alle Fragen richtig beantwortet') : tr('Quiz abgeschlossen')}</h2><p className="muted">{result.score}{tr(" von ")}{result.total}{tr(" Fragen richtig \u00B7 ")}{mode === 'exam' ? tr('Prüfungsmodus') : tr('Lernmodus')}</p><p className="muted">{tr(persistenceEnabled && !warning ? 'Das Ergebnis ist in deinem lokalen Lernverlauf erfasst.' : 'Das Ergebnis bleibt bis zum Neuladen oder Schließen in diesem Tab.')}</p><div className="button-row centered"><button className="button primary" onClick={() => restart()}><RotateCcw size={16}/>{tr("Alles wiederholen")}</button>{result.wrongQuestionIds.length > 0 && <button className="button secondary" onClick={() => restart(result.wrongQuestionIds)}>{tr("Nur Fehler wiederholen (")}{result.wrongQuestionIds.length})</button>}</div></div>
      {result.wrongQuestionIds.length > 0 && <><h2 className="review-heading">{tr("Falsch beantwortete Fragen")}</h2><div className="review-list">{questions.filter(q => result.wrongQuestionIds.includes(q.id)).map(q => <article key={q.id} className="glass review-card"><h3>{tr(q.prompt)}</h3><p><strong>{tr("Deine Antwort:")}</strong> {describeAnswer(q, answers[q.id], tr)}</p><p className="correct"><strong>{tr("Richtige Antwort:")}</strong> {solution(q, tr)}</p><p className="muted">{tr(q.explanation)}</p><MaterialSources ids={q.materialIds}/></article>)}</div></>}
      <Sources quiz={quiz}/></div>;
    if (!question)
        return <EmptyState title={tr("Keine Fragen vorhanden")}/>;
    const answer = answers[question.id];
    const correct = checked && isCorrect(question, answer);
    const isLast = index === questions.length - 1;
    return <div className="learning-session quiz-live" data-mode={mode} data-paused={paused}>{sessionHeader}
    <section className="question-card"><div className="quiz-kicker"><p className="eyebrow">{tr({ single: 'EINE ANTWORT', multiple: 'MEHRERE ANTWORTEN MÖGLICH', boolean: 'RICHTIG ODER FALSCH', matching: 'ZUORDNUNG' }[question.type])}</p><QuizEmblem id={quiz.id}/></div><h2 ref={focus} tabIndex={-1}>{tr(question.prompt)}</h2>
      <AnswerInputs key={question.id} question={question} answer={answer} disabled={checked} onChange={a => setAnswers(p => ({ ...p, [question.id]: a }))}/>
      {checked && <div className={correct ? "quiz-talk celebrate" : "quiz-talk"}><QuizPet/><div role="status" className={`feedback ${correct ? 'success' : 'incorrect'}`}><strong>{correct ? <CircleCheck size={20}/> : <X size={20}/>} {correct ? tr('Richtig beantwortet!') : tr('Noch nicht ganz.')}</strong>{!correct && <p>{tr("Richtige Antwort: ")}{solution(question, tr)}</p>}<p>{tr(question.explanation)}</p><MaterialSources ids={question.materialIds}/></div></div>}
      <div ref={actions} className="question-actions"><span className="muted">{mode === 'exam' ? tr('Auswertung am Ende') : tr('Direktes Feedback')}</span>{mode === 'learn' && !checked ? <button className="button primary" disabled={!isComplete(question, answer)} onClick={() => setChecked(true)}>{tr("Antwort pr\u00FCfen")}<Check size={17}/></button> : <button className="button primary" disabled={!isComplete(question, answer)} onClick={() => {
                if (pendingNext.current) return;
                if (isLast)
                    finish();
                else {
                    pendingNext.current = true;
                    changeWithMotion(() => { setIndex(index + 1); setChecked(false); pendingNext.current = false; }, { direction: 'forward' });
                }
            }}>{isLast ? tr('Ergebnis anzeigen') : tr('Nächste Frage')}<ArrowRight size={17}/></button>}</div>
    </section><Sources quiz={quiz}/></div>;
}
function AnswerInputs({ question: q, answer, disabled, onChange }: {
    question: Question;
    answer?: Answer;
    disabled: boolean;
    onChange: (a: Answer) => void;
}) {
    const { tr } = useI18n();
    const [rightOptions] = useState(() => q.type === 'matching' ? shuffle(q.pairs) : []);
    if (q.type === 'matching')
        return <div className="matching-inputs">{q.pairs.map(p => <label key={p.id}><span>{tr(p.left)} {disabled && (answer && !Array.isArray(answer) && answer[p.id]===p.id ? <Check size={18}/> : <X size={18}/>)}</span><select disabled={disabled} value={answer && !Array.isArray(answer) ? answer[p.id] ?? '' : ''} onChange={e => onChange({ ...(!Array.isArray(answer) ? answer : {}), [p.id]: e.target.value })}><option value="">{tr("Antwort w\u00E4hlen \u2026")}</option>{rightOptions.map(o => <option key={o.id} value={o.id}>{tr(o.right)}</option>)}</select></label>)}</div>;
    const selected = Array.isArray(answer) ? answer : [];
    return <fieldset className="answer-options"><legend className="sr-only">{q.type === 'multiple' ? tr('Wähle alle richtigen Antworten') : tr('Wähle eine Antwort')}</legend>{q.options.map((o, i) => <label className={`answer-option ${disabled ? (q.correctOptionIds.includes(o.id) ? 'correct' : selected.includes(o.id) ? 'wrong' : '') : selected.includes(o.id) ? 'selected' : ''}`} key={o.id}><input name={q.id} type={q.type === 'multiple' ? 'checkbox' : 'radio'} disabled={disabled} checked={selected.includes(o.id)} onChange={() => onChange(q.type === 'multiple' ? (selected.includes(o.id) ? selected.filter(x => x !== o.id) : [...selected, o.id]) : [o.id])}/><span className="answer-letter">{String.fromCharCode(65 + i)}</span><span>{tr(o.text)}</span>{disabled && (q.correctOptionIds.includes(o.id) ? <Check aria-hidden size={19}/> : selected.includes(o.id) && <X aria-hidden size={19}/>)}</label>)}</fieldset>;
}
function Sources({ quiz }: {
    quiz: Quiz;
}) { const { tr } = useI18n(); return <><MaterialSources ids={quiz.materialIds} title={tr("Unterlagen zu diesem Quiz")}/>{quiz.sources.length > 0 && <details className="sources"><summary>{tr("Weitere Quellen & Hinweise")}</summary>{quiz.example && <p>{tr("Redaktionell erstellte Beispielfragen. Spielformen k\u00F6nnen sich \u00FCberschneiden; die Fragen beziehen sich auf den jeweils vorherrschenden Aspekt.")}</p>}<ul>{quiz.sources.map(s => <li key={s}><a href={s} target="_blank" rel="noopener noreferrer">{new URL(s).hostname}<ArrowRight size={13}/></a></li>)}</ul></details>}</>; }
