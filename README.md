<<<<<<< HEAD
# BriefReady — Round 3 build | THE TOPPERS

BriefReady turns unstructured client requests into editable, evidence-grounded project briefs. The product is designed around three stages: intake, evidence verification, and team alignment.

## Project structure

```text
BriefReady/
├── frontend/                 # React + Vite application (deploy to Vercel)
├── backend/                  # FastAPI API (deploy to Render)
│   ├── app/main.py
│   ├── main.py
│   ├── requirements.txt
│   ├── .env.example
│   └── .env                  # Create locally; never commit
├── START_FRONTEND.bat
├── START_BACKEND.bat
├── render.yaml
├── vercel.json
└── README.md
```

## Run locally on Windows

1. Install Python 3.11+ and Node.js 20+.
2. Open the project folder in VS Code.
3. Run `START_BACKEND.bat`. On first run it creates `backend/.venv`, installs dependencies and copies `.env.example` to `.env`.
4. Open `backend/.env`. For local use, SQLite is the default. Add your Gemini key to `GEMINI_API_KEY`.
5. Run `START_FRONTEND.bat` in a second terminal/window.
6. Open the Vite URL, normally `http://localhost:5173`.
7. Create an account using email and password. The API docs are at `http://localhost:8000/docs`.

### Environment variables

`backend/.env`:

```env
DATABASE_URL=sqlite:///./briefready.db
JWT_SECRET=use-a-long-random-secret
GEMINI_API_KEY=your-gemini-key
GEMINI_MODEL=gemini-2.5-flash
GOOGLE_CLIENT_ID=
FRONTEND_ORIGINS=http://localhost:5173
MAX_UPLOAD_MB=15
```

`frontend/.env` (optional):

```env
VITE_API_BASE_URL=http://localhost:8000
```

Never put Gemini, database, JWT, or OAuth client secrets in `frontend/.env`, `VITE_*` variables, source code, or GitHub. Only the non-secret API base URL belongs in the frontend.

## Render + Vercel deployment

### 1. Render API

- Create a Render **Web Service** from this repository.
- Set **Root Directory** to `backend`.
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
- Add a Render PostgreSQL database in the same region as the API service.
- Set the backend environment variables:
  - `DATABASE_URL`: Render PostgreSQL **Internal Database URL**, using the exact value provided by Render.
  - `JWT_SECRET`: generate a long random secret.
  - `GEMINI_API_KEY`: your Gemini API key.
  - `GEMINI_MODEL`: `gemini-2.5-flash` (change only if your account has a different supported model).
  - `FRONTEND_ORIGINS`: your exact Vercel production URL, e.g. `https://your-app.vercel.app`.
  - `GOOGLE_CLIENT_ID`: leave empty until Google OAuth is configured.
  - `MAX_UPLOAD_MB`: `15`.
- Deploy and verify `https://YOUR-RENDER-SERVICE.onrender.com/health` returns `{"status":"ok",...}`.

### 2. Vercel frontend

- Import the same GitHub repository into Vercel.
- Root directory: repository root (leave it at `./`).
- The included `vercel.json` builds `frontend/` and publishes `frontend/dist`.
- Add `VITE_API_BASE_URL=https://YOUR-RENDER-SERVICE.onrender.com` in Vercel project environment variables.
- Deploy. Then update Render's `FRONTEND_ORIGINS` to the exact Vercel domain and redeploy/restart the API.

### 3. Database safety

The backend creates the initial SQLAlchemy tables at startup. For a long-lived production product, add Alembic migrations before changing database models. Use Render's **Internal Database URL** only between services in the same Render region. Keep database credentials private.

## Current functionality

- Email/password registration and login with hashed passwords and signed bearer tokens.
- Personal workspace created at signup; users can create additional team workspaces.
- Workspace-scoped briefs, editable content, version snapshots, comments, status changes and approved-only PDF export.
- PDF and DOCX text extraction (up to 10 documents in the UI, 15 MB each by default).
- Gemini-backed structured brief analysis with exact-substring quote verification. Invalid generated quotes are excluded.
- Explicit missing fields, ambiguities, conflicts and client questions in the analysis response.
- Human review is required; the readiness indicator measures field completeness, not factual accuracy.
- Google sign-in endpoint is prepared but requires a Google OAuth Client ID and a frontend OAuth flow to be configured. It is not active until those credentials and the Google sign-in UI are added.

## Important current limitations

- Personal and team workspaces are implemented. Open team discovery and self-joining are enabled to match the selected open-registration model. Fine-grained member roles, invitation links and owner-managed removal are not yet implemented.
- Comments and version history are available for a saved brief. There is no live WebSocket collaboration; refresh/reopen to see other members' latest changes.
- Scanned/image-only PDFs need OCR, which is not included. Selectable-text PDFs and DOCX are supported.
- The PDF export currently includes the approved brief fields and verified evidence. It is a first branded report version, not a fully configurable document designer.
- Google OAuth is not active until configured as described above.
- Gemini responses can still omit or misclassify details. Quote matching reduces fabricated citations, but does not guarantee perfect analysis. A human must verify the brief.

## Hackathon disclosure

This Round 3 package uses the team's existing Round 2 BriefReady React/Vite frontend as its starting codebase and restructures it into separate `frontend/` and `backend/` directories. Round 3 additions include the FastAPI backend, database/authentication layer, AI analysis and evidence checks, document extraction, collaboration endpoints, deployment configuration and updated interface. Existing Round 2 source was not newly authored during Round 3. Confirm the final disclosure format with the organizers and follow the event's rules for identifying reused code and AI-assisted work.

AI assistance was used in planning and implementation. Third-party libraries and services are listed in `backend/requirements.txt` and `frontend/package.json`.
=======
# BriefReady · Round 2 frontend

This is a ready-to-apply React + Vite frontend overlay for the BriefReady project. It replaces the starter app files and keeps the existing dependencies.

## Apply to the Vite project

Copy `src/App.jsx`, `src/App.css`, `src/index.css`, `index.html`, and `public/briefready.svg` into the matching locations in the existing project. Allow Windows to replace `src/App.jsx`, `src/App.css`, `src/index.css`, and `index.html` when prompted. Create `public` if it is missing.

Then start or refresh the local app with `npm run dev` and open the local address Vite prints.

## Included

- Responsive intake dashboard and navigation for Overview, Requests, and Briefs.
- Editable original client request, sample request, deterministic starter analysis, source quotes, and confirmed / needs clarification / still missing groupings.
- Editable project brief, dynamic deliverables checklist, prioritized client questions, copy brief, copy questions, and text download.
- Browser-local draft saving with `localStorage`; no server or API is used.
- Keyboard focus styles, mobile layout, working status messages, and custom favicon.

## Prototype note

The analyzer uses simple phrase matching in the browser. Treat its classifications as a first pass and review the source request before sharing the brief. Drafts stay in the current browser profile.
>>>>>>> 35688f423567e4fd73586528826dacb88214b1ff
