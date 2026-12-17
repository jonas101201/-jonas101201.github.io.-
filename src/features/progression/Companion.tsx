import { PetCanvas } from './PetCanvas';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../../i18n/context';
import { useStudioMotionPaused } from './studioMotion';
import { companionProgress, companions, type CompanionId } from './companions';
import type { Look } from './cosmetics';
import { useMissionRecommendations } from './useMissionRecommendations';
import { useProgression } from './store';
import { CompanionSpeech } from './CompanionSpeech';
import motionDuration from './companion-motion.json';
import './studio.css';

export type CompanionMotion = 'idle' | 'greet' | 'celebrate' | 'still';
export type CompanionExpression = 'neutral' | 'happy' | 'excited' | 'curious' | 'focused' | 'surprised' | 'proud' | 'thoughtful';
const modelRoot = import.meta.env.BASE_URL + 'worlds/models/';
const posterSizes = 'auto, 224px';

function hdImage(filename: string) {
  return `${modelRoot}${filename}.webp 176w, ${modelRoot}${filename}-hd.webp 352w`;
}

export function CompanionVisual({ id, stage = 0, look = {}, motion = 'idle', reaction, expression, interactive = false, smooth = false, accessoryPreview, onVisible }: {
  id: CompanionId; stage?: number; look?: Look; motion?: CompanionMotion; reaction?:import('./models3d').Pose; expression?: CompanionExpression; interactive?: boolean; smooth?: boolean; accessoryPreview?: string; onVisible?: () => void;
}) {
  const node = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState('');
  const paused = useStudioMotionPaused();
  const layers = [look.rings, look.crystals, look.particles, look.crown].filter(Boolean);
  const eyes = look.eyes === 'eyes-dual';
  const face = expression ?? (look.expression === 'expression-smile' ? 'happy' : 'neutral');
  const expressionSuffix = (eyes ? '-dual' : '') + (face === 'neutral' ? '' : face === 'happy' ? '-smile' : '-' + face);
  const poster = accessoryPreview && id === 'orbit' ? accessoryPreview + '-accessory.webp'
    : stage || expressionSuffix ? id + '-stage-' + stage + expressionSuffix + '.webp' : id + '-poster.webp';
  const layered = Boolean(accessoryPreview || expressionSuffix || layers.length);
  const canPlay = (typeof WebGL2RenderingContext==='undefined'||(id!=='orbit'&&id!=='ember'&&id!=='pflanziska')) && !smooth && interactive && visible && !paused && !layered && motion !== 'still';
  // The HD set covers every base character and all four Orbit stages.
  const hdMotion = canPlay && (stage === 0 || id === 'orbit');
  const sprite = canPlay
    ? modelRoot + id + (stage ? '-stage-' + stage : '') + '-' + motion + (hdMotion ? '-motion-hd.webp' : '-sprite.webp')
    : '';
  const hasHdPoster = !accessoryPreview && ['neutral', 'happy'].includes(face);
  useEffect(() => {
    if (!interactive) return;
    if (typeof IntersectionObserver !== 'function') { setVisible(true); return; }
    const observer = new IntersectionObserver(entries => setVisible(entries.some(entry => entry.isIntersecting)));
    if (node.current) observer.observe(node.current);
    return () => observer.disconnect();
  }, [interactive]);
  useEffect(() => {
    if (visible && !paused) onVisible?.();
  }, [visible, paused, onVisible]);
  const animated = Boolean(sprite && loaded === sprite);
  const duration = motion === 'still' ? undefined : `${motionDuration[id][motion]}ms`;
  return <div ref={node} className="companion-model companion-figure" data-character={id} data-motion={motion} data-visible={interactive && visible && !paused}
      data-sprite={animated || undefined} data-body={look.body} data-companion-color={look['companion-color']}>
    <PetCanvas id={id} look={look} stage={stage} expression={face} motion={reaction??motion}/>
    <div className="companion-figure-art">
      <img className="companion-poster" src={modelRoot + (smooth && hasHdPoster ? poster.replace('.webp','-hd.webp') : poster)}
        srcSet={!smooth && hasHdPoster ? hdImage(poster.slice(0, -5)) : undefined} sizes={hasHdPoster ? posterSizes : undefined}
        width="176" height="176" decoding="async" loading="lazy" alt=""/>
      {!accessoryPreview && layers.map(layer =>
        <img key={layer} className="companion-accessory" src={modelRoot + id + '-' + layer + '.webp'}
          srcSet={hdImage(id + '-' + layer)} sizes={posterSizes} width="176" height="176" decoding="async" loading="lazy" alt=""/>)}
      {sprite && <span className="companion-sprite-viewport" hidden={!animated} aria-hidden="true">
        <img key={sprite} className={hdMotion ? "companion-motion-clip" : "companion-sprite"} src={sprite} onLoad={() => setLoaded(sprite)} alt="" decoding="async"
          style={{ '--companion-duration': duration } as CSSProperties}/>
      </span>}
    </div>
  </div>;
}

export function Companion() {
  const { tr } = useI18n();
  const { state, enabled, dispatch } = useProgression();
  const [previewStage, setPreviewStage] = useState<number | null>(null);
  type PreviewMotion=Exclude<import('./models3d').Pose,'still'>;
  const [testMotion, setTestMotion] = useState<PreviewMotion>('greet');
  const [replay, setReplay] = useState<{ id: CompanionId; motion: PreviewMotion; count: number }>();
  const [previewExpression, setPreviewExpression] = useState<CompanionExpression | undefined>();
  useEffect(() => {
    if (!replay) return;
    const duration = replay.motion==='unlock'?2250:replay.motion==='idle'?motionDuration[replay.id].idle:1500;
    const timer = window.setTimeout(() => setReplay(undefined), duration + 450);
    return () => window.clearTimeout(timer);
  }, [replay]);
  const expressions: readonly [CompanionExpression, string][] = [
    ['neutral','Neutral'], ['happy','Glücklich'], ['excited','Begeistert'], ['curious','Neugierig'],
    ['focused','Konzentriert'], ['surprised','Überrascht'], ['proud','Stolz'], ['thoughtful','Nachdenklich'],
  ];
  const active = companions.find(item => item.id === state.activeCompanion) ?? companions[0];
  const activeMission = state.missions.find(mission => mission.status === 'active');
  const recommendations = useMissionRecommendations(state, enabled);
  const recommendation = enabled ? activeMission?.plan ?? recommendations[0] : undefined;
  return <section className="progress-section">
    <div className="glass dashboard-panel">
      <h2>{tr('Lernbegleiter')}</h2>
      <p>{tr(active.role)} · {tr(active.description)}</p>
      <p><Link className="text-link" to="/fortschritt/studio">{tr('LernHub Studio')}</Link></p>
      <label className="studio-field">{tr('Entwicklungsstufe ansehen')}
        <select value={previewStage ?? ''} onChange={event => { setReplay(undefined); setPreviewStage(event.target.value === '' ? null : Number(event.target.value)); }}>
          <option value="">{tr('Aktuelle Stufe')}</option>
          {['Origin','Awakened','Ascended','Celestial'].map((name, index) => <option value={index} key={name}>{name}</option>)}
        </select>
      </label>
      <label className="studio-field">{tr('Gesichtsausdruck ansehen')}
        <select value={previewExpression ?? ''} onChange={event => { setReplay(undefined); setPreviewExpression(expressions.find(([value]) => value === event.target.value)?.[0]); }}>
          <option value="">{tr('Automatisch')}</option>
          {expressions.map(([value, label]) => <option key={value} value={value}>{tr(label)}</option>)}
        </select>
      </label>
      <label className="studio-field">{tr('Bewegung testen')}
        <select value={testMotion} onChange={event => {
          const value = event.target.value;
          if (value==='joy'||value==='think'||value==='unlock'||value==='encourage'||value === 'idle' || value === 'greet' || value === 'celebrate') {
            setTestMotion(value);
            setReplay(undefined);
          }
        }}>
          <option value="idle">{tr('Ruhebewegung')}</option>
          <option value="greet">{tr('Begrüßung')}</option>
          <option value="think">{tr('Nachdenken')}</option>
          <option value="joy">{tr('Freude')}</option>
          <option value="encourage">{tr('Ermutigung')}</option>
          <option value="unlock">{tr('Freischaltung')}</option>
          <option value="celebrate">{tr('Lernabschluss')}</option>
        </select>
      </label>
    </div>
    <div className="progress-tile-grid">
      {companions.map(item => {
        const progress = companionProgress(state, item.id);
        const rehearsing = replay?.id === item.id ? replay : undefined;
        return <article className="glass dashboard-panel studio-companion-card" key={item.id}>
          <button type="button" className="companion-motion-preview" aria-label={tr('Bewegung von {0} abspielen', [item.name])}
            onClick={() => setReplay(previous => ({ id: item.id, motion: testMotion, count: (previous?.count ?? 0) + 1 }))}>
            <CompanionVisual key={rehearsing?.count ?? 0} id={item.id}
              stage={previewStage ?? progress.stage} look={rehearsing ? undefined : state.equipped}
              expression={rehearsing ? undefined : previewExpression} interactive={Boolean(rehearsing) || state.activeCompanion === item.id}
              reaction={rehearsing?.motion} motion={rehearsing?.motion==='celebrate'?'celebrate':rehearsing?.motion==='greet'?'greet':'idle'}/>
          </button>
          {item.id === active.id && recommendation && <CompanionSpeech title={recommendation.title} active={Boolean(activeMission)}/>}
          <h3>{item.name} · {tr(item.role)}</h3>
          <p>{tr(item.description)}</p>
          <p>{progress.unlocked ? progress.stageName : tr(item.requirement)}</p>
          {progress.unlocked && progress.next && <p>{tr('{0} von {1} Lernleistungen bis {2}', [progress.points, progress.next.required, progress.next.label])}</p>}
          {progress.unlocked ? <button type="button" className="button secondary" disabled={!enabled || state.activeCompanion === item.id} onClick={() => void dispatch({ type: 'companion-select', id: item.id })}>
            {tr(state.activeCompanion === item.id && enabled ? 'Aktiver Begleiter' : 'Als Begleiter auswählen')}
          </button> : <Link className="button secondary" to={item.id === 'ember' ? '/fortschritt/store' : '/fortschritt'}>{tr(item.id === 'ember' ? 'Reward Store' : 'Fortschritt')}</Link>}
        </article>;
      })}
    </div>
  </section>;
}
