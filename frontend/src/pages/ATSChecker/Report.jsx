import { useParams } from 'react-router-dom';
import { useState } from 'react';
import { Download } from 'lucide-react';
import { useApi, useResource } from '../../services/api';
import { Button, Panel, Title, Resource, Bar, Failure } from '../../components/UI';
export default function ATSReport() {
  const { reportId } = useParams();
  const state = useResource('/ats/report/' + reportId),
    api = useApi();
  const [busy, set] = useState(false),
    [error, fail] = useState('');
  async function download() {
    set(true);
    fail('');
    try {
      const blob = await api('/ats/download/' + reportId, undefined, { blob: true });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'ATS_Report_' + reportId + '.pdf';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (e) {
      fail(e.message);
    } finally {
      set(false);
    }
  }
  return (
    <Resource state={state}>
      {({ report: r }) => (
        <>
          <div className="spread">
            <Title tag="Résumé analysis" title={r.jobRole} />
            <Button disabled={busy} onClick={download}>
              <Download />
              {busy ? 'Preparing…' : 'Download PDF'}
            </Button>
          </div>
          <Failure error={error} />
          <div className="grid">
            <Panel title={r.atsScore + '/100 · ' + r.verdict}>
              <p>{r.detailedAnalysis}</p>
              {['keyword', 'format', 'experience', 'skills'].map(
                (k) => r[k + 'Score'] != null && <Bar key={k} label={k} value={r[k + 'Score']} />,
              )}
            </Panel>
            <Panel title="Keyword coverage">
              {['found', 'missing'].map((k) => (
                <div key={k}>
                  <h3>{k === 'found' ? 'Matched' : 'Missing'}</h3>
                  <p>{r[k + 'Keywords']?.join(' · ') || 'None identified'}</p>
                </div>
              ))}
              {r.skillsAnalysis?.map((s) => (
                <Bar key={s.name} label={s.name} value={s.score} />
              ))}
            </Panel>
          </div>
          <Panel title="Recommended edits">
            {r.suggestions?.map((s) => (
              <div key={s.title}>
                <strong>{s.title}</strong>
                <p>{s.description}</p>
              </div>
            ))}
          </Panel>
          <Button secondary to="/tools/ats-checker">
            Check another résumé
          </Button>
        </>
      )}
    </Resource>
  );
}
