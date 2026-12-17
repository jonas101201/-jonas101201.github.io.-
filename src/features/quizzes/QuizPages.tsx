import { PetCanvas } from '../progression/PetCanvas';
import { useStudioMotionPaused } from '../progression/studioMotion';
import { CompletionReward } from '../progression/CompletionReward';
import { recordLearningCompletion } from '../progression/completion';
import { ContentRouteLink } from '../../components/ContextLinks';
import { useListFilters } from '../../hooks/useListFilters';
import { changeWithMotion } from '../../utils/motion';
import { QuizHeader, Review, Score, Burst } from './QuizEffects';
import { useI18n } from "../../i18n/context";
import { MaterialSources } from '../../components/MaterialSources';
import { classroom } from '../../features/classroom/config';
import { lazy, Suspense, useRef, useState, useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { BookOpen, Play, ArrowRight, Check, CircleCheck, RotateCcw, Sparkles, Trophy, Layers, Gem, Sprout, X, Clock3 } from 'lucide-react';
import { catalog, subjectName, fieldName } from '../../data/catalog';
import { EmptyState, ExampleBadge, PageHeading } from '../../components/ui';
import { useProgress } from '../../hooks/useProgress';
import type { Question, Quiz } from '../../types/content';
import { evaluate, isComplete, isCorrect, prepareQuestions, shuffle, solution, type Answer } from './engine';
import { useCompanionVisibility } from '../../theme/preferences';
import { useProgressionConsent } from '../progression/useProgressionConsent';
import './quiz.css';

const PersonalPet = lazy(() => import('../study-sheets/ReaderPet'));

function QuizPet({pose}:{pose?:import('../progression/models3d').Pose}) {
    const [visible] = useCompanionVisibility();
    const personal = useProgressionConsent();
    if (!visible) return null;
    const orbit = <span className="quiz-orbit"><img src={import.meta.env.BASE_URL+'worlds/orbit.webp'} alt="Orbit" width="320" height="296"/><PetCanvas id="orbit" motion={pose}/></span>;
    return <div className="quiz-pet">{personal ? <Suspense fallback={orbit}><PersonalPet pose={pose}/></Suspense> : orbit}</div>;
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

export function QuizList({ subjectId, learningFieldId, embedded=false, examOnly=false }: {
    subjectId?:string; learningFieldId?:string; embedded?:boolean; examOnly?:boolean;
}) {
    const {tr,count}=useI18n();
    const {subject,field,setSubject,setField,fields,params,setFilters}=useListFilters(subjectId,learningFieldId);
    const {progress}=useProgress();
    const paused=useStudioMotionPaused();
    const exam=examOnly||params.get('quizmodus')==='pruefung';
    const quizzes=catalog.quizzes.filter(q=>(!subject||q.subjectId===subject)&&(!field||q.learningFieldId===field));
    return <div className="quiz-library" data-paused={paused}>
      {!embedded && <div className="q-hero glass">
        <PageHeading eyebrow={subject?tr(subjectName(subject)):classroom.name} title={tr(examOnly?'Prüfungstraining':'Quizze')}
          description={tr(exam?'Quizze ohne Zwischenfeedback. Die Auswertung mit Lösungen erhältst du nach der letzten Frage.':'Lernmodus · Direktes Feedback nach jeder Antwort.')}/>
        <div className="q-art"><Sparkles/><QuizPet pose="think"/></div>
      </div>}
      {!examOnly&&<div className="q-config">
        {!embedded&&<div className="inline-filters"><select aria-label={tr("Quiz-Fach")} value={subject} onChange={e => setSubject(e.target.value)}><option value="">{tr("Alle F\u00E4cher")}</option>{catalog.subjects.map(s => <option value={s.id} key={s.id}>{tr(s.title)}</option>)}</select><select aria-label={tr("Quiz-Lernfeld")} disabled={!fields.length} value={field} onChange={e => setField(e.target.value)}><option value="">{tr("Alle Lernfelder")}</option>{fields.map(f => <option key={f.id} value={f.id}>{tr(f.title)}</option>)}</select></div>}
        <div className="q-switch" data-exam={exam}>
          <button aria-pressed={!exam} onClick={()=>setFilters({quizmodus:''})}><BookOpen size={17}/>{tr('Lernmodus')}</button>
          <button aria-pressed={exam} onClick={()=>setFilters({quizmodus:'pruefung'})}><Clock3 size={17}/>{tr('Prüfungsmodus')}</button>
        </div>
      </div>}
      {quizzes.length?<div className="q-grid">{quizzes.map((q,i)=>{
        const results=progress.quizResults.filter(r=>r.quizId===q.id&&r.mode===(exam?'exam':'learn')&&r.total===q.questions.length);
        const last=results.at(-1);
        const best=Math.max(0,...results.map(r=>r.score));
        return <article className="q-choice glass" key={q.id} style={{animationDelay:Math.min(i,5)*48+'ms'}}>
          <div className="quiz-kicker"><small>{tr(subjectName(q.subjectId))} · {tr(fieldName(q.learningFieldId))}</small><QuizEmblem id={q.id}/></div>
          <h2>{tr(q.title)}</h2>
          <p>{tr(q.description)}</p>
          <div className="q-facts">{count(q.questions.length,'questions')} · {count(new Set(q.questions.map(x=>x.type)).size,'tasks')} {exam&&' · '+tr('Ohne Zeitlimit')}</div>
          {q.example&&<ExampleBadge/>}
          {last&&<div className="q-record"><span>{tr('Bestleistung')} {best}/{last.total}</span><span>{tr('Letzter Versuch: ')}{last.score}/{last.total}</span>
            <div className="q-track"><i style={{width:best/last.total*100+'%'}}/></div>{tr('Versuche: {0}',[results.length])}</div>}
          <ContentRouteLink className="button primary" to={'/quizze/'+q.id+'?modus='+(exam?'pruefung':'lernen')}><Play size={16}/>{tr(exam?'Training starten':'Quiz starten')}<ArrowRight size={17}/></ContentRouteLink>
        </article>;
      })}</div>:<EmptyState title={tr('Keine Quizze vorhanden')}>{tr('Für diese Auswahl ist noch kein Quiz hinterlegt.')}<Link className="button secondary" to="/quizze">{tr('Alle Quizze ansehen')}</Link></EmptyState>}
    </div>;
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
    const [seconds,setSeconds]=useState(0);
    const startedAt = useRef(Date.now());
    const [reward, setReward] = useState<{ xp: number; credits: number } | null>(null);
    const roundVersion = useRef(0);
    const pendingNext = useRef(false);
    const checkedAt = useRef(0);
    const focus = useRef<HTMLHeadingElement>(null);
    const { progress, saveQuiz, persistenceEnabled, warning } = useProgress();
    const question = questions[index];
    useEffect(() => { focus.current?.focus({ preventScroll: true }); }, [index, finished]);
    const actions = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (checked) {
            const panel=actions.current?.previousElementSibling;
            if(panel && panel.getBoundingClientRect().height>window.innerHeight-180) panel.scrollIntoView?.({block:'start'});
            else actions.current?.scrollIntoView?.({block:'nearest'});
        }
        else if (finished) focus.current?.closest(".quiz-live")?.scrollIntoView?.({block:"start"});
        else if (focus.current && focus.current.getBoundingClientRect().top < 70)
            focus.current.scrollIntoView?.({block:'start'});
    }, [checked, index, finished]);
    function finish() {
        if (saved.current) return;
        saved.current = true;
        setSeconds(Math.max(0,Math.floor((Date.now()-startedAt.current)/1000)));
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
    const sessionHeader=<QuizHeader title={tr(quiz.title)} context={tr(subjectName(quiz.subjectId))} exam={mode==='exam'} done={finished}
      current={finished?questions.length:index} total={questions.length} dirty={Object.keys(answers).length>0} checked={checked&&!finished} answered={index+Number(!!question&&isComplete(question,answers[question.id]))}/>;
    if(result){
      const wrong=result.wrongQuestionIds;
      const full=result.total===quiz.questions.length;
      const best=Math.max(result.score,...previous.map(r=>r.score));
      return <div className="learning-session quiz-live" data-paused={paused}>
        {sessionHeader}
        <section className="quiz-result glass">
          <h2 tabIndex={-1} ref={focus}>{tr(wrong.length?'DEIN ERGEBNIS':'Alle Fragen richtig beantwortet')}</h2>
          <Score score={result.score} total={result.total} seconds={seconds} paused={paused}/>
          <CompletionReward reward={reward} encouraging={wrong.length>0}/>
          {full&&<p className="q-history">{tr('Bestleistung')} {best}/{result.total} {last&&<> · {tr('Letzter Versuch: ')}{last.score}/{last.total}</>}</p>}
          <div className="button-row centered">
            {wrong.length>0&&<button className="button primary" onClick={()=>restart(wrong)}><RotateCcw size={17}/>{tr('Nur Fehler wiederholen (')}{wrong.length})</button>}
            <button className={'button '+(wrong.length?'secondary':'primary')} onClick={()=>restart()}>{tr('Alles wiederholen')}</button>
          </div>
          <Link className="text-link" to={mode==='exam'?'/pruefungstraining':'/quizze'}>{tr(mode==='exam'?'Prüfungstraining':'Alle Quizze')}</Link>
          <p className="muted">{tr(persistenceEnabled&&!warning?'Das Ergebnis ist in deinem lokalen Lernverlauf erfasst.':'Das Ergebnis bleibt bis zum Neuladen oder Schließen in diesem Tab.')}</p>
        </section>
        {wrong.length>0&&<><h2 className="review-heading">{tr('Falsch beantwortete Fragen')}</h2>
          {questions.map((q,i)=>wrong.includes(q.id)&&<Review key={q.id} quizId={quiz.id} q={q} answer={answers[q.id]} position={i+1}/>)}</>}
        <Sources quiz={quiz}/>
      </div>;
    }
    if (!question)
        return <EmptyState title={tr("Keine Fragen vorhanden")}><Link to="/quizze">{tr("Alle Quizze ansehen")}</Link></EmptyState>;
    const answer = answers[question.id];
    const correct = checked && isCorrect(question, answer);
    let streak=0;
    if(correct) for(let i=index;i>=0;i--){
      const item=questions[i]!;
      if(!isCorrect(item,answers[item.id]))break;
      streak++;
    }
    const isLast = index === questions.length - 1;
    return <div className="learning-session quiz-live" data-feedback={checked?(correct?'right':'wrong'):undefined} data-mode={mode} data-paused={paused}>{sessionHeader}
    <section className="question-card" key={question.id}><div className="q-prompt glass"><div className="quiz-kicker"><p className="eyebrow">{tr({ single: 'EINE ANTWORT', multiple: 'MEHRERE ANTWORTEN MÖGLICH', boolean: 'RICHTIG ODER FALSCH', matching: 'ZUORDNUNG' }[question.type])}</p><QuizEmblem id={quiz.id}/></div>{quiz.example&&<ExampleBadge/>}<h2 ref={focus} tabIndex={-1}>{tr(question.prompt)}</h2></div>
      <div className="q-options" data-kind={question.type}><AnswerInputs key={question.id} question={question} answer={answer} disabled={checked} onChange={a => setAnswers(p => ({ ...p, [question.id]: a }))}/></div>
      {checked && <div className={correct ? "quiz-talk celebrate" : "quiz-talk"}><QuizPet pose={correct?'joy':'encourage'}/><div role="status"  className={`feedback ${correct ? 'success' : 'incorrect'}`}><strong>{correct ? <CircleCheck size={20}/> : <X size={20}/>} {correct ? tr('Richtig beantwortet!') : tr('Noch nicht ganz.')}</strong>{streak>=3&&<span className="q-streak"><Sparkles size={16}/>{tr('{0} richtige Antworten in Folge',[streak])}{[5,10].includes(streak)&&<Burst/>}</span>}{!correct && <p>{tr("Richtige Antwort: ")}{solution(question, tr)}</p>}<p>{tr(question.explanation)}</p><MaterialSources ids={question.materialIds}/></div></div>}
      <div ref={actions} className="question-actions"><span className="muted">{mode === 'exam' ? tr('Auswertung am Ende') : tr('Direktes Feedback')}</span>{mode === 'learn' && !checked ? <button className="button primary" disabled={!isComplete(question, answer)} onClick={() => {if(!checked){checkedAt.current=performance.now();setChecked(true);}}}>{tr("Antwort pr\u00FCfen")}<Check size={17}/></button> : <button key="advance" className="button primary" disabled={!isComplete(question, answer)} onClick={event => {
                if (checked && event.detail>0 && performance.now()-checkedAt.current<225) return;
                if (pendingNext.current) return;
                if (isLast)
                    finish();
                else {
                    pendingNext.current = true;
                    const advance=()=>{setIndex(index + 1);setChecked(false);pendingNext.current=false;};
                    if(paused) advance(); else changeWithMotion(advance, { direction: 'forward' });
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
        return <div className="matching-inputs">{q.pairs.map(p => <label key={p.id} data-linked={!!(answer&&!Array.isArray(answer)&&answer[p.id])}><span>{tr(p.left)} {disabled && (answer && !Array.isArray(answer) && answer[p.id]===p.id ? <Check size={18}/> : <X size={18}/>)}</span><select disabled={disabled} value={answer && !Array.isArray(answer) ? answer[p.id] ?? '' : ''} onChange={e => onChange({ ...(!Array.isArray(answer) ? answer : {}), [p.id]: e.target.value })}><option value="">{tr("Antwort w\u00E4hlen \u2026")}</option>{rightOptions.map(o => <option key={o.id} value={o.id}>{tr(o.right)}</option>)}</select>{answer&&!Array.isArray(answer)&&answer[p.id]&&<small>{tr(q.pairs.find(item=>item.id===answer[p.id])?.right)}</small>}</label>)}</div>;
    const selected = Array.isArray(answer) ? answer : [];
    return <fieldset className="answer-options"><legend className="sr-only">{q.type === 'multiple' ? tr('Wähle alle richtigen Antworten') : tr('Wähle eine Antwort')}</legend>{q.options.map((o, i) => <label className={`answer-option ${disabled ? (q.correctOptionIds.includes(o.id) ? 'correct' : selected.includes(o.id) ? 'wrong' : '') : selected.includes(o.id) ? 'selected' : ''}`} key={o.id}><input name={q.id} type={q.type === 'multiple' ? 'checkbox' : 'radio'} disabled={disabled} checked={selected.includes(o.id)} onChange={() => onChange(q.type === 'multiple' ? (selected.includes(o.id) ? selected.filter(x => x !== o.id) : [...selected, o.id]) : [o.id])}/><span className="answer-letter">{disabled&&q.correctOptionIds.includes(o.id)?<Check/>:disabled&&selected.includes(o.id)?<X/>:q.type==='boolean'?(o.id==='a1'?<Check/>:<X/>):String.fromCharCode(65+i)}</span><span>{tr(o.text)}</span>
      {!disabled&&<span className="q-indicator" aria-hidden>{selected.includes(o.id)&&<Check size={16}/>}</span>}
      {disabled&&q.correctOptionIds.includes(o.id)&&<Burst/>}{disabled && (q.correctOptionIds.includes(o.id) ? <span className="sr-only">{tr('Richtig')}</span> : selected.includes(o.id) && <span className="sr-only">{tr('Falsch')}</span>)}</label>)}</fieldset>;
}
function Sources({ quiz }: {
    quiz: Quiz;
}) { const { tr } = useI18n(); return <><MaterialSources ids={quiz.materialIds} title={tr("Unterlagen zu diesem Quiz")}/>{quiz.sources.length > 0 && <details className="sources"><summary>{tr("Weitere Quellen & Hinweise")}</summary>{quiz.example && <p>{tr("Redaktionell erstellte Beispielfragen. Spielformen k\u00F6nnen sich \u00FCberschneiden; die Fragen beziehen sich auf den jeweils vorherrschenden Aspekt.")}</p>}<ul>{quiz.sources.map(s => <li key={s}><a href={s} target="_blank" rel="noopener noreferrer">{new URL(s).hostname}<ArrowRight size={13}/></a></li>)}</ul></details>}</>; }
