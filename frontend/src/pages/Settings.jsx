import { UserProfile } from '@clerk/react';
import { Title } from '../components/UI';
import { useDraft } from '../services/api';
export default function Settings() {
  const [voice, set] = useDraft('voice', false);
  return (
    <>
      <Title title="Settings" tag="Preferences & profile" />
      <label className="row">
        <input type="checkbox" checked={voice} onChange={(e) => set(e.target.checked)} /> Read
        questions aloud in this tab
      </label>
      <p>Browser playback may require a click first.</p>
      <UserProfile routing="hash" />
    </>
  );
}
