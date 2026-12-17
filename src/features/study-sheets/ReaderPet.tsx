import { useI18n } from '../../i18n/context';
import { useProgression } from '../progression/store';
import { companions, companionProgress } from '../progression/companions';
import { CompanionVisual } from '../progression/Companion';
import { useCompanionGreeting } from '../progression/studioMotion';

export default function ReaderPet({pose}:{pose?:import('../progression/models3d').Pose}) {
  const {state} = useProgression();
  const {tr} = useI18n();
  const [reaction,replay] = useCompanionGreeting();
  const pet = companions.find(c=>c.id===state.activeCompanion) ?? companions[0];
  return <button type="button" className="gr-pet" aria-label={tr('Bewegung von {0} abspielen',[pet.name])} onClick={replay}>
    <CompanionVisual id={pet.id} look={state.equipped} stage={companionProgress(state,pet.id).stage}
      interactive smooth reaction={reaction?undefined:pose} motion={reaction?'greet':'idle'}/>
  </button>;
}
