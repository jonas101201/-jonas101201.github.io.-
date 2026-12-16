import { useI18n } from '../i18n/context';
export function LoadingSkeleton() {
  const { tr } = useI18n();
  if (/^#\/quizze\/[^/?]+/.test(window.location.hash)) {
    return <div className="app-shell loading-shell" role="status" aria-label={tr('LernHub wird geladen')}>
      <p>{tr('LernHub wird geladen …')}</p>
      <div className="quiz-loading" aria-hidden="true">
        <div className="skeleton skeleton-line"/>
        <div className="skeleton skeleton-card glass"/>
        {[0,1,2,3].map(i=><div key={i} className="skeleton skeleton-block"/>)}
      </div>
    </div>;
  }
  return <div className="app-shell loading-shell" role="status" aria-label={tr('LernHub wird geladen')}><p>{tr('LernHub wird geladen …')}</p><div className="skeleton-heading skeleton" aria-hidden="true"/><div className="skeleton-grid" aria-hidden="true">{[0, 1, 2].map(i => <div key={i} className="skeleton-card glass"><div className="skeleton-line skeleton"/><div className="skeleton-line skeleton"/><div className="skeleton-block skeleton"/></div>)}</div></div>;
}
