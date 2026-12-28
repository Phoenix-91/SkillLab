import { useState } from 'react';
import { Mail, Send } from 'lucide-react';
import { useApi, useDraft } from '../services/api';
import { Button, Title, Panel, Field, Failure, Confirm, Toast } from '../components/UI';
export default function Email() {
  const api = useApi();
  const [context, set] = useDraft('context'),
    [draft, edit] = useDraft('email', null);
  const [busy, status] = useState(''),
    [error, fail] = useState(''),
    [confirm, ask] = useState(false),
    [sent, success] = useState(false);
  async function run(send) {
    if (busy) return;
    ask(false);
    fail('');
    success(false);
    status(send ? 'Sending…' : 'Drafting…');
    try {
      if (send) {
        await api('/email/send', draft);
        edit(null);
        set('');
        success(true);
      } else edit(await api('/email/generate', { context }));
    } catch (e) {
      fail(e.message);
    } finally {
      status('');
    }
  }
  return (
    <div className="narrow">
      <Title title="Email assistant" tag="Follow-up">
        <p>Describe your message, then review the draft before sending.</p>
      </Title>
      <Panel>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            draft ? ask(true) : run(false);
          }}
        >
          <fieldset disabled={!!busy}>
            {draft ? (
              Object.entries({ recipient: 'Recipient', subject: 'Subject', body: 'Message' }).map(
                ([key, label]) => (
                  <Field
                    key={key}
                    label={label}
                    as={key === 'body' ? 'textarea' : 'input'}
                    type={key === 'recipient' ? 'email' : 'text'}
                    rows={10}
                    required
                    value={draft[key] || ''}
                    onChange={(e) => edit({ ...draft, [key]: e.target.value })}
                  />
                ),
              )
            ) : (
              <Field
                as="textarea"
                label="Email context"
                rows={7}
                maxLength={6000}
                required
                placeholder="Who are you writing to? Include their email address, the role and what you want to say."
                value={context}
                onChange={(e) => set(e.target.value)}
              />
            )}
            <Failure error={error} />
            <div className="row">
              {draft && (
                <Button type="button" secondary onClick={() => edit(null)}>
                  Edit context
                </Button>
              )}
              <Button>
                {draft ? <Send /> : <Mail />}
                {busy || (draft ? 'Review & send' : 'Generate draft')}
              </Button>
            </div>
          </fieldset>
        </form>
      </Panel>
      {confirm && (
        <Confirm
          title="Send this email?"
          close={() => ask(false)}
          action="Send email"
          confirm={() => run(true)}
        >
          Send “{draft.subject}” to {draft.recipient} from the configured mailbox?
        </Confirm>
      )}
      {sent && <Toast>Email sent</Toast>}
    </div>
  );
}
