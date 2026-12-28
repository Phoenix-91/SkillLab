import { Link } from 'react-router-dom';
import { useResource, useDraft } from '../services/api';
import { Title, Panel, Button, Empty, Resource } from '../components/UI';
export default function Resumes() {
  const state = useResource('/resume');
  const [form, set] = useDraft('setup', { jobRole: '', experienceLevel: 'junior' });
  const select = (resumeId) => () => set({ ...form, resumeId });
  return (
    <>
      <div className="spread">
        <Title title="Your résumés" tag="Practice library" />
        <Button to="/interview/setup" onClick={select('')}>
          Use a new PDF
        </Button>
      </div>
      <Resource state={state}>
        {(rows) =>
          rows.length ? (
            <Panel>
              {rows.map((r) => (
                <Link className="line" key={r._id} to="/interview/setup" onClick={select(r._id)}>
                  <div>
                    <strong>{r.filename}</strong>
                    <p>
                      {new Date(r.createdAt).toLocaleDateString()} ·{' '}
                      {r.structuredData?.skills?.slice(0, 6).join(', ')}
                    </p>
                  </div>
                  <span>Practice ↗</span>
                </Link>
              ))}
            </Panel>
          ) : (
            <Empty mascot="butterfly">Upload a résumé when you start your first interview.</Empty>
          )
        }
      </Resource>
    </>
  );
}
