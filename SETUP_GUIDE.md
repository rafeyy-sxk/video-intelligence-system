# Setup & Run Guide

## Prerequisites

### Required Software:
1. **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
2. **Python** (v3.8 or higher) - [Download](https://www.python.org/)
3. **npm** (comes with Node.js)

### Environment Variables:
Make sure you have the following environment files configured:

#### Frontend (`.env.local` - root directory):
```env
NEXT_PUBLIC_SUPABASE_URL=https://hsgapahorhcrnzousjdz.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
NEXT_PUBLIC_API_URL=http://localhost:8000
```

#### Backend (`api/.env` - api directory):
```env
SUPABASE_URL=https://hsgapahorhcrnzousjdz.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
GEMINI_PRO_API_KEY=your_gemini_api_key_here
```

---

## Installation Steps

### 1. Install Frontend Dependencies
```bash
npm install
```

### 2. Install Backend Dependencies
```bash
cd api
pip install -r requirements.txt
cd ..
```

**Note:** On Windows, you might need to use `python -m pip` instead of `pip`.

---

## Running the Application

### Option 1: Run in Separate Terminals (Recommended for Development)

#### Terminal 1 - Backend API (Port 8000):
```bash
npm run api
```
**OR** manually:
```bash
cd api
uvicorn main:app --reload --port 8000
```

#### Terminal 2 - Frontend (Port 3000):
```bash
npm run dev
```

### Option 2: Quick Start Scripts

You can also run them separately:
- Backend: `npm run api`
- Frontend: `npm run dev`

---

## Access the Application

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:8000
- **API Docs:** http://localhost:8000/docs (Swagger UI)
- **API Health:** http://localhost:8000/health

---

## First-Time Setup Checklist

1. ✅ Install Node.js and Python
2. ✅ Run `npm install` in root directory
3. ✅ Run `pip install -r requirements.txt` in `api/` directory
4. ✅ Configure `.env.local` (frontend) with Supabase credentials
5. ✅ Configure `api/.env` (backend) with Supabase and Gemini credentials
6. ✅ Run SQL migration: Execute `api/init_tables.sql` in Supabase SQL Editor
7. ✅ Start backend: `npm run api` (or `cd api && uvicorn main:app --reload --port 8000`)
8. ✅ Start frontend: `npm run dev` (in root directory)
9. ✅ Open browser to http://localhost:3000

---

## Troubleshooting

### Backend Issues:
- **Port 8000 already in use:** Change port in `package.json` script or kill the process using port 8000
- **Python module not found:** Make sure you installed requirements: `pip install -r api/requirements.txt`
- **Supabase connection error:** Check your `api/.env` file has correct credentials

### Frontend Issues:
- **Port 3000 already in use:** Next.js will automatically use the next available port (3001, 3002, etc.)
- **Module not found:** Run `npm install` to install dependencies
- **Environment variables not loading:** Make sure `.env.local` is in the root directory (not in `app/`)

### Common Solutions:
```bash
# Clear Next.js cache
rm -rf .next
npm run dev

# Reinstall dependencies (if needed)
rm -rf node_modules
npm install

# Check if ports are in use (Windows)
netstat -ano | findstr :3000
netstat -ano | findstr :8000
```

---

## Production Build

### Build Frontend:
```bash
npm run build
npm start
```

### Run Backend (Production):
```bash
cd api
uvicorn main:app --host 0.0.0.0 --port 8000
```

---

## Notes

- Backend must run on port 8000 (frontend expects this in `NEXT_PUBLIC_API_URL`)
- Frontend runs on port 3000 by default
- Both servers should be running simultaneously for full functionality
- Backend supports hot-reload (auto-restarts on code changes)
- Frontend supports hot-reload (auto-refreshes on code changes)

