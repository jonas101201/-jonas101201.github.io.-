import { useEffect, useState } from 'react';

export function ClayBackground({ paused = false }: { paused?: boolean }) {
  const [hidden, setHidden] = useState(() => document.hidden);
  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);
  return <div className="clay-background" data-paused={paused || hidden} aria-hidden="true">
    <span className="clay-orb clay-orb-one"/>
    <span className="clay-orb clay-orb-two"/>
    <span className="clay-orb clay-orb-three"/>
  </div>;
}
