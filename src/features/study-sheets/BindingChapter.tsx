import { ArrowDown, ChevronDown, Compass, Eye, HandHeart, HeartHandshake, Lightbulb, MessageCircle, Shield, Shuffle, Signpost, UserRound, type LucideIcon } from 'lucide-react';
import { MaterialSources } from '../../components/MaterialSources';
import { useI18n } from '../../i18n/context';
import type { StudyTopic } from './data';
import './binding-chapter.css';

const icons: Record<string, LucideIcon[]> = {
  typen: [HeartHandshake, Shield, HandHeart, Shuffle],
  repraesentation: [Eye, UserRound, Signpost],
};

export function BindingChapter({topic, full}: {topic: StudyTopic; full: boolean}) {
  const {tr} = useI18n();
  const {id, table, caseStudy, context} = topic;
  const sequence = id === 'arbeitsmodelle';
  const cause = id === 'ursachen' || id === 'folgen';
  const practice = sequence || id === 'verhalten' || id === 'stoerungen';
  const example = <>
    <p>{tr(caseStudy.scenario)}</p>
    <dl>
      <dt>{tr('Einordnen')}</dt><dd>{tr(caseStudy.analysis)}</dd>
      <dt>{tr('Begründet handeln')}</dt><dd>{tr(caseStudy.action)}</dd>
    </dl>
  </>;
  const exampleTitle = <h2 className="gr-subtitle"><MessageCircle size={18} aria-hidden/>{tr('Praxisbeispiel mit Einordnung')}</h2>;
  return <div className="binding-chapter" data-topic={id} data-full={full}>
    <h2 className="sr-only">{tr('Begriff und Bedeutung')}</h2>
    <p className="binding-intro">{tr(topic.intro)}</p>
    <ol className="binding-rows" role="list">
      {table?.rows.map(([name,meaning,response],i) => {
        const Icon = icons[id]?.[i] ?? (practice ? HandHeart : Compass);
        const label = tr(name);
        return <li key={name}>
          <h3>
            <span className="binding-symbol" aria-hidden>{sequence ? i+1 : <Icon size={19}/>}</span>
            {sequence ? label.replace(/^\d+\s*·\s*/, '') : label}
          </h3>
          {!full && table.summaries ? <p>{tr(table.summaries[i])}</p> : <>
            {id==='typen' && <strong>{tr(table.headers[1])}</strong>}
            <p>{tr(meaning)}</p>
            <div className={practice ? 'binding-action' : 'binding-effect'}>
              <strong>{cause && <ArrowDown size={16} aria-hidden/>}{tr(table.headers[2])}</strong>
              <p>{tr(response)}</p>
            </div>
          </>}
        </li>;
      })}
    </ol>
    {full && <section>
      <h2 className="gr-subtitle">{tr('Zusammenhänge und Einordnung')}</h2>
      {topic.points?.map(point=><p key={point}>{tr(point)}</p>)}
    </section>}
    {full ? <section className="binding-example">{exampleTitle}{example}</section> :
      <details className="binding-example"><summary>{exampleTitle}<ChevronDown size={18} aria-hidden/></summary>{example}</details>}
    <aside><h2 className="gr-subtitle"><Lightbulb size={18} aria-hidden/>{tr('Auf einen Blick')}</h2><p>{tr(topic.takeaway)}</p></aside>
    <MaterialSources ids={topic.materialIds} title={context?.title} note={context?.text}/>
  </div>;
}
