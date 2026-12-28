import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApi, useDraft, useResource } from '../services/api';
import { Button, Title, Panel, Failure, Field, Upload } from '../components/UI';
import { EXPERIENCE_LEVELS, JOB_ROLES } from '../utils/constants';
export default function Setup({ ats = false }) {
  const api = useApi(),
    go = useNavigate();
  const resumes = useResource(ats ? null : '/resume');
  const [form, set] = useDraft(ats ? 'ats' : 'setup', {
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
        if (ats) {
          status('Analyzing résumé…');
          body.append('jobRole', jobRole);
          const r = await api('/ats/analyze', body);
          go('/tools/ats-checker/report/' + r.reportId);
          return;
        }
        status('Reading résumé…');
        const r = await api('/resume/upload', body);
        resumeId = r.resumeId;
        set({ ...form, resumeId });
        pick(null);
        resumes.retry();
      }
      status('Preparing your first question…');
      const r = await api('/interviews/start', { resumeId, jobRole, experienceLevel });
      go('/interview/' + r.sessionId);
    } catch (e) {
      fail(e.message);
    } finally {
      status('');
    }
  }
  return (
    <div className="narrow">
      <Title
        title={ats ? 'Check your résumé' : 'Set up your interview'}
        tag={ats ? 'ATS checker' : 'Practice · 15 questions'}
      >
        <p>
          {ats
            ? 'Find role-specific keywords and improvements.'
            : 'Choose a role and answer by voice or text.'}
        </p>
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
            {!ats && (
              <>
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
              </>
            )}
            {!form.resumeId && <Upload file={file} onChange={pick} />}
            <Failure error={error} />
            <Button>
              {busy || (ats ? 'Analyze résumé' : 'Begin interview')}
              <ArrowRight />
            </Button>
          </fieldset>
        </form>
      </Panel>
    </div>
  );
}
