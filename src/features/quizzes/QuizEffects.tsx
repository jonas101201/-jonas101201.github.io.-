import { useEffect, useRef, type CSSProperties } from 'react';
import { ArrowLeft, ChevronDown, Clock3, Trophy, Check, X, Sparkles, Target, BookOpen } from 'lucide-react';
import { ContextBackLink } from '../../components/ContextLinks';
import { useI18n } from '../../i18n/context';
import type { Question } from '../../types/content';
import { MaterialSources } from '../../components/MaterialSources';
import { describeAnswer, solution, type Answer } from './engine';
import { ContentRouteLink } from '../../components/ContextLinks';

export function Burst({large=false}:{large?:boolean}) {
  return <span className="q-burst" aria-hidden>{Array.from({length:large?16:6},(_,i)=>
    <i key={i} style={{'--angle':i*(large?22.5:60)+'deg','--reach':(large?80:23)+i%3*9+'px'} as CSSProperties}/>)}</span>;
}

export function Score({score,total,seconds,paused}:{score:number;total:number;seconds:number;paused:boolean}) {
  const {tr}=useI18n();
  const number=useRef<HTMLSpanElement>(null);
  const pct=Math.round(score/total*100);
  useEffect(()=>{
    const node=number.current;
    if(!node || paused) return;
    const start=performance.now()+400;
    let frame=0;
    function tick(time:number){
      const t=Math.max(0,Math.min(1,(time-start)/900));
      if(node) node.textContent=String(Math.round(pct*(1-(1-t)**3)));
      if(t<1) frame=requestAnimationFrame(tick);
    }
    tick(performance.now());
    return ()=>{cancelAnimationFrame(frame);node.textContent=String(pct);};
  },[pct,paused]);
  const Badge=score===total?Trophy:pct>=80?Sparkles:Target;
  return <div className="q-score" data-rank={score===total?'gold':pct>=80?'mint':pct>=50?'sky':'calm'}>
    <div className="q-meter">
      <svg viewBox="0 0 120 120" aria-hidden><circle cx="60" cy="60" r="54"/><circle cx="60" cy="60" r="54" pathLength="100" strokeDasharray={score/total*100+' 100'}/></svg>
      <strong aria-hidden><span ref={number}>{pct}</span> %</strong><span className="sr-only">{pct} %</span>
      <span className="q-medal"><Badge aria-hidden/>{pct>=80&&!paused&&<Burst large={score===total}/>}</span>
    </div>
    <div className="q-stats">
      <span><Check/>{tr('{0} richtig',[score])}</span>
      <span><X/>{tr('{0} falsch',[total-score])}</span>
      <span><Clock3 aria-label={tr('Dauer')}/>{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</span>
    </div>
  </div>;
}

const references:Record<string,string>={
 'aufbau-vertraute-personen':'bindungsphasen','aufbau-rueckversicherung':'sicherheit-exploration',
 'aufbau-schnell-aber-unpassend':'feinfuehligkeit'
};
export function Review({q,answer,position,quizId}:{q:Question;answer?:Answer;position:number;quizId:string}){
 const {tr}=useI18n();
 const topic=quizId==='bk1-lf3-bindung-aufbau'&&references[q.id];
 return <details className="q-review glass">
   <summary><span><b>{tr('Frage {0}',[position])} · {tr('Falsch')}</b>{tr(q.prompt)}</span><ChevronDown/></summary>
   <p><strong>{tr('Deine Antwort:')}</strong> {describeAnswer(q,answer,tr)}</p>
   <p className="q-solution"><strong>{tr('Richtige Antwort:')}</strong> {solution(q,tr)}</p>
   <p>{tr(q.explanation)}</p>
   {topic&&<ContentRouteLink className="text-link" to={'/lernzettel/bk1-lf3/'+topic}><BookOpen size={16}/> {tr('Im Lernzettel ansehen')}</ContentRouteLink>}
   <MaterialSources ids={q.materialIds}/>
 </details>;
}

export function QuizHeader({title,context,exam,done,current,total,dirty,checked,answered}:{title:string;context:string;exam:boolean;done:boolean;current:number;total:number;dirty:boolean;checked:boolean;answered:number}){
 const {tr}=useI18n();
 const dialog=useRef<HTMLDialogElement>(null);
 const pending=useRef<HTMLAnchorElement|null>(null);
 const completed=current+Number(checked);
 const label=tr(exam?'Prüfungstraining':'Alle Quizze');
 const to=exam?'/pruefungstraining':'/quizze';
 useEffect(()=>{
   if(!dirty||done)return;
   function intercept(event:MouseEvent){
     const link=event.target instanceof Element?event.target.closest('a'):null;
     if(!link||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||link.target==='_blank'||link.hasAttribute('download'))return;
     if(pending.current===link){pending.current=null;return;}
     if(!dialog.current?.showModal)return;
     event.preventDefault();event.stopPropagation();
     pending.current=link;dialog.current.showModal();
   }
   function unload(e:BeforeUnloadEvent){e.preventDefault();e.returnValue=true;}
   document.addEventListener('click',intercept,true);
   window.addEventListener('beforeunload',unload);
   return ()=>{document.removeEventListener('click',intercept,true);window.removeEventListener('beforeunload',unload);};
 },[dirty,done]);
 return <header className="learning-session-header">
   <div className="q-top">
    <ContextBackLink className="back-link" to={to} aria-label={label}><ArrowLeft/></ContextBackLink>
    <div className="quiz-progress" aria-live="polite"><span key={current}>{done?tr('Quiz abgeschlossen'):tr('Frage {0} von {1}',[current+1,total])}</span></div>
    <span className="q-mode">{exam?<Clock3/>:<BookOpen/>}<span>{tr(exam?'Prüfungsmodus':'Lernmodus')}</span></span>
   </div>
   <progress className="sr-only" aria-label={tr('Quizfortschritt')} value={completed} max={total}/>
   <div className="q-track" aria-hidden><i style={{width:completed/total*100+'%'}}>{completed>0&&completed%5===0&&<Burst key={completed}/>}</i></div>
   <h1 title={context}>{title}</h1>
   <dialog className="q-exit" ref={dialog} aria-labelledby="exit-title" onCancel={()=>{pending.current=null;}}>
    <h2 id="exit-title">{tr('Quiz verlassen?')}</h2>
    <p>{tr('Beantwortet: {0} von {1}',[answered,total])}</p>
    <p>{tr('Diese Runde wird beim Verlassen verworfen. Deine bisherigen Ergebnisse bleiben erhalten.')}</p>
    <button className="button primary" onClick={()=>{pending.current=null;dialog.current?.close();}}>{tr('Weiterlernen')}</button>
    <button className="button secondary" onClick={()=>{dialog.current?.close();pending.current?.click();}}>{tr('Quiz verlassen')}</button>
   </dialog>
 </header>;
}
