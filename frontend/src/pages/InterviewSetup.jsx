import { preloadAvatars } from '../components/PixelAvatar';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApi, useDraft, useResource } from '../services/api';
import { Button, Title, Panel, Failure, Field, Upload } from '../components/UI';
import { EXPERIENCE_LEVELS, JOB_ROLES } from '../utils/constants';
export default function Setup() {
  useEffect(preloadAvatars, []);
  const api = useApi(),
    go = useNavigate();
  const resumes = useResource('/resume');
  const [form, set] = useDraft('setup', {
    jobRole: '',
    experienceLevel: 'junior',
    resumeId: '',
  });
  const [file, pick] = useState(null),
    [busy, status] = useState(''),
    [error, fail] = useState('');
  const change = (field) => (e) => set({ ...form, [field]: e.target.value });
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    fail('');
    let { resumeId, jobRole, experienceLevel } = form;
    try {
      if (file) {
        const body = new FormData();
        body.append('resume', file);
        status('Reading résumé…');
        const r = await api('/resume/upload', body);
        resumeId = r.resumeId;
        set({ ...form, resumeId });
        pick(null);
        resumes.retry();
      }
      status('Preparing your first question…');
      const r = await api('/interviews/start', { resumeId, jobRole, experienceLevel });
      go('/interview/' + r.sessionId, { state: { greeting: true } });
    } catch (e) {
      fail(e.message);
    } finally {
      status('');
    }
  }
  return (
    <div className="narrow">
      <Title
        mascot={busy ? 'thinking' : 'idle'}
        title="Set up your interview"
        tag="Practice · 15 questions"
      >
        <p>Choose a role and answer by voice or text.</p>
      </Title>
      <Panel>
        <form onSubmit={submit}>
          <fieldset disabled={!!busy}>
            <Field
              label="Target role"
              list="roles"
              required
              maxLength={120}
              placeholder="e.g. Frontend Developer"
              value={form.jobRole}
              onChange={change('jobRole')}
            />
            <datalist id="roles">
              {JOB_ROLES.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </datalist>
            <Field
              label="Experience level"
              as="select"
              value={form.experienceLevel}
              onChange={change('experienceLevel')}
            >
              {EXPERIENCE_LEVELS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </Field>
            <Failure {...resumes} />
            {(resumes.data?.length > 0 || form.resumeId) && (
              <Field
                label="Résumé"
                as="select"
                value={form.resumeId}
                onChange={(e) => {
                  pick(null);
                  change('resumeId')(e);
                }}
              >
                <option value="">Upload a new PDF</option>
                {resumes.data?.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.filename}
                  </option>
                ))}
                {form.resumeId && !resumes.data?.some((r) => r._id === form.resumeId) && (
                  <option value={form.resumeId}>Selected résumé</option>
                )}
              </Field>
            )}
            {!form.resumeId && <Upload file={file} onChange={pick} />}
            <Failure error={error} />
            <Button>
              {busy || 'Begin interview'}
              <ArrowRight />
            </Button>
          </fieldset>
        </form>
      </Panel>
    </div>
  );
}
