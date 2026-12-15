import { lazy, Suspense, useState, useRef, useEffect } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Users, Handshake, Shapes, Route, ArrowLeft, ArrowRight, BookOpen, Check, CircleCheck, Layers, Lightbulb, Printer, Target, CalendarDays, ChevronDown, Sparkles } from 'lucide-react';
import { ContextBackLink, ContentRouteLink } from '../../components/ContextLinks';
import { MaterialSources } from '../../components/MaterialSources';
import { useI18n } from '../../i18n/context';
import { useCompanionVisibility } from '../../theme/preferences';
import { useProgressionConsent } from '../progression/useProgressionConsent';
import { useStudioMotionPaused } from '../progression/studioMotion';
import { topicPath, type StudySheet } from './data';
import './group-reader.css';

const PersonalPet = lazy(() => import('./ReaderPet'));
const symbols = [Users, Handshake, Shapes, Route];
const phases = ['Forming', 'Storming', 'Norming', 'Performing', 'Deforming'];
// Self-assessment is temporary and independent of XP and stored progress.
const secure = new Set<string>();

function ReaderCompanion() {
  const [shown] = useCompanionVisibility();
  const personal = useProgressionConsent();
  const paused = useStudioMotionPaused();
  const holder = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (!shown || !holder.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)));
    observer.observe(holder.current);
    return () => observer.disconnect();
  }, [shown]);
  if (!shown) return null;
  const orbit = <span className="gr-orbit"><img src={import.meta.env.BASE_URL+'worlds/orbit.webp'} width="320" height="296" alt=""/><span className="gr-eyes"><i/><i/></span></span>;
  return <div ref={holder} className="gr-space" data-paused={paused || !visible}>
    <Sparkles aria-hidden="true"/>
    <Suspense fallback={orbit}>{personal ? <PersonalPet/> : <OrbitButton paused={paused}>{orbit}</OrbitButton>}</Suspense>
  </div>;
}

function OrbitButton({children, paused}: {children: React.ReactNode; paused: boolean}) {
  const {tr} = useI18n();
  return <button type="button" className="gr-pet" aria-label={tr('Bewegung von {0} abspielen',['Orbit'])}
    onClick={e => {
      if (paused) return;
      const node = e.currentTarget;
      node.getAnimations().forEach(a => a.cancel());
      node.animate(['none','translateY(-7%) rotate(-12deg)','rotate(9deg)','rotate(-4deg)','none'].map(transform=>({transform})),
        {duration:850,easing:'ease-in-out'});
    }}>{children}</button>;
}

export default function GroupReader({sheet, current}: {sheet: StudySheet; current: number}) {
  const {tr} = useI18n();
  const {state, pathname} = useLocation();
  const parent = `/lernzettel/${sheet.id}`;
  const detail = pathname.replace(/\/$/, '') !== parent;
  const [params, setParams] = useSearchParams();
  const full = params.get('ansicht') === 'lang';
  const [marked,setMarked] = useState(() => new Set(secure));
  const names = [tr('Merkmale'),tr('Funktionen'),tr('Gruppenarten'),tr('Gruppenphasen')];
  const titles = [tr('Was macht eine Gruppe aus?'),tr('Was gibt uns eine Gruppe?'),tr('Wie unterscheide ich Gruppen?'),tr('Wie entwickelt sich eine Gruppe?')];
  const x = sheet.sections[current]!;
  const next = sheet.sections[current+1];
  const link = (part: typeof x) => topicPath(sheet,part)+(full?'?ansicht=lang':'');
  const example = x.caseStudy;
  const ready = marked.has(x.id);
  const overview = useRef<HTMLElement>(null);
  return <div className="group-reader">
    <div className="sheet-toolbar">
      <ContextBackLink className="back-link" originLabel={tr('Zurück zur vorherigen Übersicht')} to="/lernzettel"><ArrowLeft size={16}/>{tr('Alle Lernzettel')}</ContextBackLink>
      <Link className="text-link" aria-label={tr('Alle Unterthemen zusammen öffnen')} state={state} to={'/lernzettel/'+sheet.id+'?ansicht=gesamt'}><Printer size={16}/> <span>{tr('Alle Unterthemen zusammen öffnen')}</span></Link>
    </div>
    <header className="gr-hero glass">
      <strong>BK2 · {tr('Lernfeld 5')}</strong>
      {detail ? <Link className="gr-title" aria-label={tr('Zur Themenübersicht')} to={parent} state={state}>{tr(sheet.title)}</Link> : <h1 className="gr-title">{tr(sheet.title)}</h1>}
      <div><CalendarDays size={16}/> GLN · 08.01.2027 <Target size={16}/> {tr('4 Lernziele')}</div>
      <ReaderCompanion/>
    </header>
    <div className="gr-layout">
      <nav className="gr-goals glass" aria-label={tr('Deine Lernziele')} ref={overview} tabIndex={-1}>
        <div><strong>{tr('Deine Lernziele')}</strong><small role="status">{tr('{0} von 4 sicher',[marked.size])}</small></div>
        <progress value={marked.size} max={4} aria-label={tr('Deine Lernziele')}/>
        {sheet.sections.map((part,i)=>{
          const Icon = marked.has(part.id) ? CircleCheck : symbols[i]!;
          return <Link key={part.id} state={state} to={link(part)} aria-current={current===i?'page':undefined}>
            <Icon size={20}/>{names[i]}{marked.has(part.id)&&<span className="sr-only">{tr('Sicher')}</span>}
          </Link>;
        })}
      </nav>
      <div className="gr-body">
        <div className="gr-modes" role="group" aria-label={tr('Lernzettel-Version')}>
          {[tr('Kompakt'),tr('Ausführlich')].map((label,i)=><button key={label} aria-pressed={full===Boolean(i)} onClick={()=>{
            const updated=new URLSearchParams(params);
            if(i) updated.set('ansicht','lang'); else updated.delete('ansicht');
            setParams(updated,{replace:true,state,preventScrollReset:true});
          }}>{i?<BookOpen size={18}/>:<Layers size={18}/>}{label}</button>)}
        </div>
        <article className="gr-content glass" key={x.id+String(full)}>
          <strong className="gr-index">{current+1} / 4 · {names[current]}</strong>
           {detail ? <h1 id={'sheet-'+x.id}>{tr(x.title)}</h1> : <h2>{titles[current]}</h2>}
          <p className="muted">{tr(sheet.objectives?.[current]?.label)}</p>
          <aside><strong><Lightbulb size={19}/> {tr('Auf den Punkt')}</strong><p>{tr(x.intro)}</p></aside>
          <h2 className="gr-subtitle">{tr('Begriff und Bedeutung')}</h2>
          <div className={x.id==='phasen'?'gr-timeline':x.id==='merkmale'&&!full?'gr-grid':'gr-list'}>
            {x.table?.rows.map(([name,meaning,action],i)=>{
              if(x.id==='merkmale'&&!full) return <div key={name}><strong>{tr(name)}</strong><p>{tr(meaning)}</p></div>;
              const timeline=x.id==='phasen';
              return <details key={name} open={full||i===0||x.id==='arten'}>
                <summary>{timeline&&<span>{i+1}</span>}{timeline?phases[i]:tr(name)}<ChevronDown size={18}/></summary>
                {timeline&&<strong>{tr(name)}</strong>}
                <p>{tr(meaning)}</p>
                <p><b>{tr(x.table?.headers[2])}</b> · {tr(action)}</p>
              </details>;
            })}
          </div>
          <h3>{tr('Zusammenhänge und Einordnung')}</h3>
          <p>{tr(x.points?.[0])}</p>
          <details open={full}><summary>{tr('Mehr dazu')}<ChevronDown size={18}/></summary>{x.points?.slice(1).map(p=><p key={p}>{tr(p)}</p>)}</details>
          <details open={full}><summary><h2 className="gr-subtitle">{tr('Praxisbeispiel mit Einordnung')} <ChevronDown size={18}/></h2></summary>
            <p>{tr(example.scenario)}</p><strong>{tr('Einordnen')}</strong><p>{tr(example.analysis)}</p>
            <strong>{tr('Begründet handeln')}</strong><p>{tr(example.action)}</p>
          </details>
          <aside><h2 className="gr-subtitle">{tr('Auf einen Blick')}</h2><p>{tr(x.takeaway)}</p></aside>
          <MaterialSources ids={x.materialIds}/>
          <div className="gr-actions">
            <button className="button secondary" aria-pressed={ready} onClick={()=>{
              if(ready) secure.delete(x.id); else secure.add(x.id);
              setMarked(new Set(secure));
            }}><Check size={18}/>{ready?tr('Sicher · zurücksetzen'):tr('Als sicher markieren')}</button>
            {next?<Link className="button primary" state={state} to={link(next)}>{tr('Weiter zu {0}',[names[current+1]!])}<ArrowRight size={17}/></Link>
              :<button className="button secondary" onClick={()=>{overview.current?.focus();overview.current?.scrollIntoView({block:'center'});}}>{tr('Deine Lernziele')}</button>}
          </div>
          <small className="muted">{tr('Markierungen gelten bis zum Neuladen.')}</small>
        </article>
        <div className="gr-actions">
          {['basis','aufbau','transfer'].map((id,i)=><ContentRouteLink className="button secondary" key={id} to={'/quizze/bk2-lf5-gruppen-'+id}>{tr('Quiz')} · {[tr('Leicht'),tr('Mittel'),tr('Schwer')][i]}</ContentRouteLink>)}
          <ContentRouteLink className="button secondary" to="/karteikarten/bk2-lf5-gruppen-karten">{tr('Karteikarten')}</ContentRouteLink>
        </div>
      </div>
    </div>
  </div>;
}
