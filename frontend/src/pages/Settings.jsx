import { useState } from 'react';
import { UserProfile } from '@clerk/react';
import { Title, Panel, Button, Failure } from '../components/UI';
import { Celebration } from '../components/PixelAvatar';
import { useDraft } from '../services/api';
export default function Settings() {
  const [voice, set] = useDraft('voice', false);
  const [choice, choose] = useState(voice);
  const [saved, mark] = useState(null);
  return (
    <>
      <Title title="Settings" tag="Preferences & profile" />
      <Panel title="Interview audio">
        <label className="row">
          <input
            type="checkbox"
            checked={choice}
            onChange={(e) => {
              choose(e.target.checked);
              mark(null);
            }}
          />
          Read questions aloud in this tab
        </label>
        <p>Browser playback may require a click first.</p>
        <Button
          disabled={choice === voice && saved !== false}
          onClick={() => mark(set(choice) ? Date.now() : false)}
        >
          Save preference
        </Button>
        {saved === false && (
          <Failure error="Storage unavailable. Your choice only applies to this view." />
        )}
        {saved && <Celebration name="love" event={saved} />}
      </Panel>
      <UserProfile routing="hash" />
    </>
  );
}
