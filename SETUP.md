# SkillLab - Quick Start Guide

## 🚀 Getting Started

### Step 1: Install Dependencies

Run these commands from the repository root.

```powershell
# Frontend
cd .\frontend
npm install
cd ..

# Backend
cd .\backend
npm install
cd ..

# AI Service
cd .\ai-service
pip install -r requirements.txt
cd ..
```

### Step 2: Configure Environment Variables

You need to obtain API keys before running the application:

**Required API Keys:**
1. **Clerk** (Authentication): https://clerk.com
   - Sign up and create a new application
   - Get `CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`

2. **Groq** (AI/LLM): https://console.groq.com
   - Sign up and generate an API key
   - Get `GROQ_API_KEY`

3. **MongoDB**: 
   - Use local MongoDB: `mongodb://localhost:27017/nexusai`
   - OR use MongoDB Atlas (free tier): https://www.mongodb.com/cloud/atlas

**Update .env files:**

`frontend/.env`:
```env
VITE_CLERK_PUBLISHABLE_KEY=<your_clerk_publishable_key>
```

`backend/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/nexusai
CLERK_SECRET_KEY=<your_clerk_secret_key>
DEEPGRAM_API_KEY=<your_deepgram_api_key>
NODE_ENV=development
```

`ai-service/.env`:
```env
GROQ_API_KEY=<your_groq_api_key>
```

### Step 3: Run with Vercel

Use the repository root as the Vercel project root. Leave the framework and build settings on automatic. Run `vercel dev` from this directory, or `vercel dev --local` to test without pulling project settings. Open http://localhost:3000 and check `/api/health` for both MongoDB and AI connectivity.

Configure these variables in the Vercel project for each environment.

- Set `VITE_CLERK_PUBLISHABLE_KEY` for the Vite build and `CLERK_SECRET_KEY` for Express.
- Set `FRONTEND_URL` to the public origin including HTTPS without a trailing slash. Allow that origin in Clerk.
- Set `MONGODB_URI`, `DEEPGRAM_API_KEY`, and `GROQ_API_KEY`.
- Set `ENVIRONMENT=production` and a shared random `AI_SERVICE_TOKEN` for Express and FastAPI.

Vercel injects `PYTHON_AI_SERVICE_URL` into Express at runtime. Leave it unset in project settings and local files. The browser uses same-origin `/api` for HTTP and captions. FastAPI has no public route.

On pushes to `main`, Vercel's Git integration can deploy independently of GitHub Actions. With all three CLI settings absent, Actions waits after tests for the `Vercel` status on the pushed commit. It fails on a failed status or after about ten minutes without success. Set the repository variable `VERCEL_PRODUCTION_URL` to the public production origin (including `https://`) to check MongoDB and FastAPI. Without it, Actions warns and only verifies the deployment status.

To deploy through the CLI after tests instead, disable automatic Git deployments to avoid duplicate builds and add all three repository secrets under **Settings → Secrets and variables → Actions**. Partial configuration fails the job. CLI deployments always check the returned deployment URL.

- `VERCEL_ORG_ID` — the owning team's ID (`orgId`)
- `VERCEL_PROJECT_ID` — the project's ID (`projectId`)
- `VERCEL_TOKEN` — a Vercel access token with access to that project

To find both IDs, run `npx vercel link` from the repository root, select the existing project and read `.vercel/project.json`. The workflow also accepts repository variables for the two IDs. Secrets take precedence. The deploy job has no GitHub environment assigned, so environment-only secrets are unavailable.

Set the production Clerk publishable key in Vercel for the remote build. The health check expects the deployment URL to allow public access to `/api/health`.

### Alternative for standalone development

Vite proxies `/api` to port 5000, and Express defaults to FastAPI on port 8000 outside Vercel. Set `FRONTEND_URL=http://localhost:5173` in `backend/.env` for Clerk.

Open **3 separate terminals** at the repository root.

**Terminal 1 - AI Service (Python)**
```powershell
cd .\ai-service
uvicorn app.main:app --reload --port 8000
```

**Terminal 2 - Backend (Node.js)**
```powershell
cd .\backend
npm run dev
```

**Terminal 3 - Frontend (React)**
```powershell
cd .\frontend
npm run dev
```

### Step 4: Access the Application

Open your browser (Chrome or Edge recommended) and go to:
**http://localhost:5173**

## 📝 First Time Setup

1. Click "Get Started" or "Sign Up"
2. Create an account with Clerk
3. You'll be redirected to the Dashboard
4. Click "Start New Interview"
5. Choose a text-based PDF résumé for browser-side extraction
6. Select job role and experience level
7. Allow microphone access when prompted
8. Start the voice interview!

## 🎤 Using Voice Features

- **Chrome/Edge**: Full support for Web Speech API
- **Firefox/Safari**: Limited support
- Click the microphone button to start speaking
- Your speech will be transcribed in real-time
- Click again to stop and send your answer
- The AI will speak the next question (can be muted)

## 🔍 Troubleshooting

**MongoDB Connection Error:**
- Make sure MongoDB is running locally
- OR update `MONGODB_URI` in backend/.env with Atlas connection string

**Clerk Authentication Error:**
- Verify your API keys are correct
- Check that keys match (publishable in frontend, secret in backend)

**Groq API Error:**
- Verify your API key is valid
- Check you have API credits available

**Voice Not Working:**
- Use Chrome or Edge browser
- Allow microphone permissions
- Check browser console for errors

**Port Already in Use:**
- Change ports in .env files if needed
- Make sure no other services are using ports 5173, 5000, or 8000

## 📚 Additional Resources

- [Clerk Documentation](https://clerk.com/docs)
- [Groq API Docs](https://console.groq.com/docs)
- [MongoDB Atlas Setup](https://www.mongodb.com/docs/atlas/getting-started/)
- [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)

## ✅ Verification

All services running correctly when you see:

- **AI Service**: `INFO: Application startup complete` on port 8000
- **Backend**: `🚀 Server running on port 5000` and `MongoDB Connected`
- **Frontend**: `Local: http://localhost:5173/`

## 🎯 Next Steps

1. Complete a practice interview
2. Review your performance report
3. Follow the 30-day action plan
4. Track your progress over time

Enjoy using SkillLab! 🚀
