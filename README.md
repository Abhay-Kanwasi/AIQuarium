# AIQuarium

A growing collection of AI and ML projects — everything from NLP and LLM experiments to AI agents and automation tools. Each project is a standalone experiment you can actually use, all wired to real APIs (Groq, HuggingFace, LangChain) with a shared Django backend and React frontend. New projects get added as I explore more areas — LangGraph, computer vision, and beyond.

## What's Inside

- **Text Summarizer** -- Paste long-form text, get a concise summary via Groq LLMs
- **Blog Generator** -- Generate full blog posts from a topic + tone, with Groq or HuggingFace as the backend
- **Groq Chat** -- Multi-turn LLM conversation with model selection (LLaMA, Qwen, etc.), adjustable temperature and token limits
- **Linux Script Generator** -- Pick an OS and packages, generate install scripts from YAML templates (stable) or via AI (beta). Includes a template manager for custom setups
- **AI Tools Directory** -- Browse, search, and filter AI models and tools stored in the database
- **Activity Logging** -- View, filter by date, and export system logs

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, TypeScript, Vite 5, MUI 5, Zustand, Axios |
| **Backend** | Python 3.10+, Django 5, Django REST Framework, SimpleJWT |
| **Database** | PostgreSQL 16 |
| **AI** | Groq API, HuggingFace Inference API, LangChain (core) |
| **Auth** | JWT (access + refresh tokens), Google OAuth 2.0 |
| **DevOps** | Docker, Docker Compose |

## Project Structure

```
AIQuarium/
├── backend/                  # Django REST API
│   ├── aiquarium/            # Project config (settings, urls)
│   ├── account/              # Auth, users, tenants, logging
│   ├── ai_modules/           # AI tools (views, models, templates)
│   ├── utils/                # Groq/HF API helpers
│   ├── scripts/              # Standalone scripts
│   ├── requirements/         # Python dependencies
│   └── manage.py
├── frontend/                 # React SPA
│   ├── src/
│   │   ├── components/       # Feature-level components
│   │   ├── pages/            # Route-level pages
│   │   ├── context/          # React context (theme)
│   │   ├── store/            # Zustand stores
│   │   ├── routes/           # Routing & protected routes
│   │   ├── helpers/          # Axios instance & interceptors
│   │   ├── themes/           # MUI theme config
│   │   ├── types/            # Shared TypeScript types
│   │   ├── constants/        # UI string constants
│   │   └── lib/              # Utilities
│   ├── package.json
│   └── vite.config.ts
├── devops/                   # Docker & deployment
│   ├── Dockerfile.backend
│   ├── Dockerfile.frontend
│   └── docker-compose.yaml
└── README.md
```

## Requirements

- **Node.js** >= 18
- **Python** >= 3.10
- **PostgreSQL** >= 14
- **Docker & Docker Compose** (for containerized setup)

## Environment Variables

Create one `.env` file in the repository root by copying `.env.example`, then fill in the values for your environment. The same file is used by Django, Vite, and Docker Compose. Keep credentials and API tokens private.

Set `DB_MODE=local` to use `LOCAL_DB_HOST`, `LOCAL_DB_NAME`, `LOCAL_DB_USER`, `LOCAL_DB_PASSWORD`, and `LOCAL_DB_PORT`; set `DB_MODE=cloud` to use the corresponding `CLOUD_DB_*` values. For a local non-Docker database, `LOCAL_DB_HOST` is usually `localhost`. In Docker, Compose points `LOCAL_DB_HOST` at its `db` service. Cloud database access from Docker uses the configured cloud host and credentials.

---

## Running with Docker

```bash
git clone https://github.com/your-username/AIQuarium.git
cd AIQuarium

# Create the shared root environment file and fill in its values
cp .env.example .env

# Start everything
docker compose -f devops/docker-compose.yaml up
```

This starts three containers:
- **backend** on port 8000 (auto-runs migrations)
- **frontend** on port 5173 (Vite dev server)
- **db** -- PostgreSQL 16

```bash
docker compose -f devops/docker-compose.yaml down       # stop
docker compose -f devops/docker-compose.yaml down -v    # stop + delete database volume
```

## Running Without Docker

Create the root `.env` as described above and set `DB_MODE=local`. Make sure PostgreSQL is running and the `LOCAL_DB_*` values match it. Then start the backend and frontend in separate terminals.

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate

pip install -r requirements/dev.txt

# Set up PostgreSQL and create the database/user configured in LOCAL_DB_*
psql -U postgres -f db_init.sql

python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser          # optional
python manage.py load_aimodel_data        # optional -- seeds AI model data
python manage.py runserver
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

---

## API Endpoints

### Auth (`/account/`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/token/` | Obtain JWT token pair |
| POST | `/api/token/refresh/` | Refresh access token |
| POST | `/api/login/` | Login with email/password |
| POST | `/api/auth/google/` | Google OAuth login |
| POST | `/api/register/` | Register new account |
| POST | `/api/forget_password/` | Change password |

### AI Tools (`/ai/`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/text_summarizer/` | Summarize text |
| POST | `/blog_generator/` | Generate a blog post |
| POST | `/groq_powered_chat/` | Chat with Groq LLM |
| GET | `/groq_powered_models/` | List available chat models |
| GET/POST | `/models/` | List/create AI model entries |

### Linux Script Generator (`/ai/linux-script-generator/`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/os/` | List operating systems |
| GET | `/packages?os=<id>` | List packages for an OS |
| POST | `/generate/stable/` | Generate script from templates |
| POST | `/generate/beta/` | Generate script with AI |
| POST | `/templates/upload/` | Upload a YAML template |
| POST | `/templates/os/create/` | Create a new OS directory |

---

## Dev Commands

```bash
# Frontend
npm run dev       # Vite dev server
npm run build     # Type-check + production build
npm run lint      # ESLint
npm run preview   # Preview production build

# Backend
python manage.py runserver           # Dev server
python manage.py makemigrations      # Generate migrations
python manage.py migrate             # Apply migrations
python manage.py createsuperuser     # Create admin user
python manage.py load_aimodel_data   # Seed AI model data
```
