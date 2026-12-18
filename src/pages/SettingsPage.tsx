import { hasPrivateBonus } from '../features/progression/engine';
import { useProgression } from '../features/progression/store';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Monitor, Moon, Sun } from 'lucide-react';
import { PageHeading } from '../components/ui';
import { useI18n } from '../i18n/context';
import { LanguageSwitcher } from '../i18n/LanguageSwitcher';
import { useCompanionVisibility, useBackgroundPreference, useThemePreference } from '../theme/preferences';

const themes = [
  { value: 'dark', label: 'Dunkel', Icon: Moon },
  { value: 'light', label: 'Hell', Icon: Sun },
  { value: 'system', label: 'Systemdarstellung', Icon: Monitor },
] as const;

function ProgressBonus() {
  const { tr } = useI18n();
  const { state, enabled, dispatch, error } = useProgression();
  const taps = useRef({ count: 0, last: 0 });
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  function reveal() {
    const now = Date.now();
    const count = now - taps.current.last > 1500 ? 1 : taps.current.count + 1;
    taps.current = { count, last: now };
    if (count === 5) setOpen(true);
  }
  return <>
    <h2 id="learning-progress-settings"><button type="button" className="progress-secret" onClick={reveal}>{tr('LernHub Progress')}</button></h2>
    {open && (!enabled ? <p role="status">{tr('Aktiviere zuerst den Progress-Speicher.')}</p>
      : hasPrivateBonus(state) ? <p role="status">{tr('8.000 HUB Credits wurden bereits gutgeschrieben.')}</p>
      : <form onSubmit={async event => {
        event.preventDefault();
        if (busy) return;
        const code = String(new FormData(event.currentTarget).get('code'));
        setBusy(true);
        setFailed(false);
        try {
          const result = await dispatch({ type: 'claim-bonus', code, at: new Date().toISOString() });
          setFailed(!result || !hasPrivateBonus(result));
        } finally { setBusy(false); }
      }}>
        <label>{tr('Bonuscode')} <input type="password" autoComplete="off" name="code" required maxLength={64}/></label>
        <button className="button primary" disabled={busy}>{tr('Einmalig 8.000 HUB Credits einlösen')}</button>
        {failed && <p role="alert">{error ? tr(error) : tr('Der Code ist ungültig.')}</p>}
      </form>)}
  </>;
}

export function SettingsPage() {
  const { tr } = useI18n();
  const [companionVisible, setCompanionVisible] = useCompanionVisibility();
  const { hash } = useLocation();
  useEffect(() => {
    const heading = document.getElementById(hash.slice(1));
    if (heading?.closest('.settings-grid')) heading.focus();
  }, [hash]);
  const { preference, setPreference } = useThemePreference();
  const [paused, setPaused] = useBackgroundPreference();
  return <>
    <PageHeading title={tr('Einstellungen')}/>
    <div className="settings-grid">
      <section className="glass prose" aria-labelledby="appearance-heading">
        <h2 id="appearance-heading" tabIndex={-1}>{tr('Erscheinungsbild')}</h2>
        <div className="button-row" role="group" aria-labelledby="appearance-heading">
          {themes.map(({ value, label, Icon }) => <button key={value} className={'button ' + (preference === value ? 'primary' : 'secondary')} aria-pressed={preference === value} onClick={() => setPreference(value)}><Icon size={17} aria-hidden="true"/>{tr(label)}</button>)}
        </div>
      </section>
      <section className="glass prose" aria-labelledby="animation-heading">
        <h2 id="animation-heading" tabIndex={-1}>{tr('Animationen')}</h2>
        <label className="settings-check"><input type="checkbox" checked={!paused} onChange={event => setPaused(!event.target.checked)}/>{tr('Animierter Hintergrund')}</label>
        <p>{tr('LernHub berücksichtigt die Einstellung „Bewegung reduzieren“ deines Geräts.')}</p>
      </section>
      <section className="glass prose" aria-labelledby="language-heading">
        <h2 id="language-heading" tabIndex={-1}>{tr('Sprache')}</h2>
        <LanguageSwitcher/>
      </section>
      <section className="glass prose" aria-labelledby="learning-progress-settings">
        <ProgressBonus/>
        <label className="settings-check"><input type="checkbox" checked={companionVisible} onChange={event => setCompanionVisible(event.target.checked)}/>{tr('Begleiter im LernHub anzeigen')}</label>
        <Link className="button secondary" to="/fortschritt/speicher">{tr('Progress-Speicher verwalten')}</Link>
      </section>
    </div>
  </>;
}
