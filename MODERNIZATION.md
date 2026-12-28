# Nexus AI modernization report

## Changes

| Finding | Resolution |
| --- | --- |
| The development middleware assigned the same user to every session. Production expected an auth object that the server never populated. | Verify Clerk bearer tokens and use the verified subject for database queries. |
| Cached interview reports skipped the ownership lookup. ATS routes lacked ownership checks. | Check the interview owner before returning cached data. Require an owner for ATS analysis, viewing and PDF download. |
| The Python service used the uploaded filename as a temporary path. Failed uploads could leave files behind. | Isolate uploads in temporary directories, check PDF headers, limit file sizes and clean up in finally blocks. |
| A session could stop after 14 answers. A reload lost the conversation, and concurrent requests could advance the same turn. | Rebuild context from MongoDB, cap older answers, check turn numbers, detect concurrent writes and commit before acknowledging a turn. |
| A parsing failure could produce a fabricated score or an empty résumé. | Report the failure and preserve the ability to retry. Never substitute a generated score for a failed report. |
| The selected Groq model returned 404. Blocking model calls ran in asynchronous handlers. | Default to openai/gpt-oss-120b, use FastAPI worker threads, and stream follow-ups through Express. Existing clients can request JSON. |
| History returned complete answers for the dashboard. | Use indexed, projected summaries joined to report scores. Preserve the original history response without the summary parameter. |
| Email could send on a countdown. | Require explicit confirmation after editing. Apply a send limit and use plain text. |
| Eager routes, remote fonts, unrelated keep-alive requests and decorative scripts increased initial loading. | Split routes, load Clerk on account routes, subset local fonts by character range and preload a responsive WebP landscape. |

Nova, the pixel landscape, the three practice badges and the favicon appear across the public and signed-in experience. The preview is an illustrative walkthrough. Dashboard metrics come from the most recent ten sessions. The report compares matching roles and levels within that window. Résumé selection reuses stored parsed data. Drafts are scoped by Clerk user and tab in session storage.

## Measurements

The baseline was the locally buildable version after dependency upgrades. Sizes are uncompressed Vite entry scripts plus module preloads, excluding external services, CSS, images and fonts.

| Measurement | Earlier | Final |
| --- | ---: | ---: |
| Initial JavaScript | 1,082,574 bytes | 190,524 bytes |
| Simulated mobile Lighthouse performance | 87 | 100 |
| Simulated mobile accessibility | 100 | 100 |
| LCP | 3.03 s | 1.75 s |
| CLS | 0.053 | 0.00017 |
| Total blocking time | 321 ms | 43 ms |

Lighthouse compared the first redesigned build and the optimized build on the local production preview. These are individual lab runs, not field measurements. There was no original-site Lighthouse run or field INP sample.

With the same available model and synthetic inputs, three paired Python follow-up calls had median times of 682 ms to the old complete answer and 591 ms to first streamed text. The new completion median was 654 ms. One new response took 7.21 s. The original configured model failed before producing text. These measurements exclude browser, network relay and database work. The browser records a performance measure named “Nexus first response frame” on streamed turns. Initial question and structured reports remain complete responses.

The old local history endpoint took 5.27 ms median over 20 warm HTTP reads with an empty database. The new populated summary controller took 3.14–6.90 ms median across separate test runs without HTTP or Clerk. No like-for-like database speedup is claimed.

## Local run

Use Node 24, Python 3.11 and MongoDB 7. Install each Node project with `npm ci`. Install `ai-service/requirements.txt` in `ai-service/.venv`. The existing local container is named `nexus-ai-mongo` and uses a separate volume named `nexus-ai-mongo-data`. If stopped, run `docker start nexus-ai-mongo`. Run the following in separate PowerShell terminals from the repository root when the services are stopped.

```powershell
Set-Location ai-service
$env:ENVIRONMENT='development'
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

```powershell
Set-Location backend
$env:HOST='127.0.0.1'
$env:NODE_ENV='development'
$env:MONGODB_URI='mongodb://127.0.0.1:27017/nexusai'
$env:PYTHON_AI_SERVICE_URL='http://127.0.0.1:8000'
$env:FRONTEND_URL='http://localhost:5173'
node --env-file=.env --env-file=../ai-service/.env src/server.js
```

```powershell
Set-Location frontend
npm run dev
```

## Verification and deployment

- Frontend runs `npm run lint`, `npm test` and `npm run build`. Backend runs `npm test` with `NEXUS_TEST_DB=1` for isolated local MongoDB integration checks. Set `NEXUS_LIVE_TEST=1` and point the backend at a running Python service for the shorter live test. The default suite skips database work without opt-in.
- AI service runs `python -m unittest discover -s tests`, `python -m compileall -q app` and `python -m pip check`. The JavaScript projects have no dedicated type-check configuration. Both npm audits were clean. Python dependency compatibility was checked, not Python security advisories.
- Reviewed 12 route layouts at widths 1440, 820 and 390. Real Clerk sign-in and registration forms loaded. Authenticated UI checks used test fixtures, including a stub for the account widget. Checked navigation, preview, role and résumé selection, typed submission, end confirmation and email cancellation. No actual sign-in, profile mutation, physical microphone capture or outgoing mail was performed.
- The database suite exercised 15 answers with a test AI. A separate live Groq run exercised two answers, streamed output and report generation. Synthetic PDF parsing, ATS analysis, email drafting and Deepgram synthesis-to-transcription passed.
- Keep `VITE_CLERK_PUBLISHABLE_KEY` and `VITE_API_URL` public-only. The frontend env file is already tracked in this checkout. Never put secrets there. Use the matching `CLERK_SECRET_KEY`, `FRONTEND_URL`, `MONGODB_URI`, `PYTHON_AI_SERVICE_URL`, `DEEPGRAM_API_KEY` and `GROQ_API_KEY` on the backend. The AI service needs `GROQ_API_KEY`. Both support `GROQ_MODEL_NAME`.
- Configure `EMAIL_USER` and `EMAIL_APP_PASSWORD` for Gmail delivery. Before deployment set `ENVIRONMENT=production` on Python and configure the same private `AI_SERVICE_TOKEN` on both servers. Keep Python private, disable proxy buffering for streamed messages and verify authorized Clerk origins. For multiple replicas, move email counters and in-flight locks to shared storage.
- Records with no provable owner, including old ownerless ATS reports and shared development sessions, remain stored. Reassign only with evidence of ownership. No historical records were migrated.
