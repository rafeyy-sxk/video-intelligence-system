# Real-Time Multi-Modal Video Intelligence System

![FastAPI](https://img.shields.io/badge/FastAPI-Backend-00C7B7?logo=fastapi&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=nextdotjs&logoColor=white)
![Gemini](https://img.shields.io/badge/Google-Gemini_Vision-4285F4?logo=google&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-yellow)

> **Production-ready video intelligence platform** — motion detection + Google Gemini Vision AI analysis with real-time alerts, tiered access, and email notifications.

---

## Overview

A full-stack video surveillance intelligence system. The backend runs continuous motion detection on video streams, sends frames to **Google Gemini Pro Vision** for AI-powered scene analysis, stores events in Supabase, and sends email alerts. The Next.js frontend provides a real-time dashboard with live feeds, event history, and settings.

Supports free and pro tiers — pro users get AI analysis, batch processing, and higher rate limits.

---

## Architecture

```
┌──────────────────────────────────────────────────────┐
│              Next.js 14 Frontend                     │
│     Real-time dashboard, live feed, event history    │
└───────────────────────┬──────────────────────────────┘
                        │ HTTPS / REST
┌───────────────────────▼──────────────────────────────┐
│                  FastAPI Backend                      │
│                                                      │
│  POST /analyze        — Gemini Vision AI analysis    │
│  POST /motion-event   — Log motion detection event   │
│  GET  /events         — Fetch event history          │
│  GET  /health         — API + Supabase status        │
│                                                      │
│  ┌─────────────────┐  ┌─────────────────────────┐   │
│  │  Gemini Vision  │  │  Email Alert Service     │   │
│  │  Pro Vision API │  │  (SMTP / smtplib)        │   │
│  └─────────────────┘  └─────────────────────────┘   │
└───────────────────────┬──────────────────────────────┘
                        │
              ┌─────────▼──────────┐
              │     Supabase        │
              │  Auth + PostgreSQL  │
              │  (JWT + RLS)        │
              └────────────────────┘
```

---

## Features

| Feature | Description |
|---|---|
| **Gemini Vision Analysis** | Frame-by-frame AI scene description using Google Gemini Pro Vision |
| **Motion Detection** | Real-time motion event logging with timestamps and metadata |
| **Tiered Access** | Free tier (motion logs) vs Pro tier (AI analysis, batch, higher limits) |
| **Email Alerts** | Automated SMTP alerts on motion detection with frame attachments |
| **Supabase Auth** | JWT authentication with Row-Level Security |
| **Batch Processing** | Pro tier batch video analysis endpoint |
| **Event History** | Full event log per user with filtering |
| **Health Monitoring** | `/health` reports Supabase + Gemini connectivity status |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS |
| Backend | FastAPI (Python), Pydantic v2 |
| AI / Vision | Google Gemini Pro Vision (`google-generativeai`) |
| Database | Supabase (PostgreSQL with RLS) |
| Auth | Supabase JWT |
| Email | SMTP (smtplib) |
| Containerization | Docker |
| Deployment | Vercel (frontend) + Railway/Render (backend) |

---

## Quickstart

### Prerequisites

- Python 3.9+, Node.js 18+
- Supabase project — [supabase.com](https://supabase.com)
- Google Gemini API key — [aistudio.google.com](https://aistudio.google.com)

### 1. Backend Setup

```bash
cd api
pip install -r requirements.txt

cp .env.example .env
# Fill in SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GEMINI_PRO_API_KEY

# Initialize database tables
# Run api/init_tables.sql in Supabase SQL Editor

uvicorn main:app --reload --port 8000
```

### 2. Frontend Setup

```bash
npm install

cp .env.example .env.local
# Fill in NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
# Set NEXT_PUBLIC_API_URL=http://localhost:8000

npm run dev
```

---

## Environment Variables

### Backend (`api/.env`)

| Variable | Description |
|---|---|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (backend only) |
| `GEMINI_PRO_API_KEY` | Google Gemini API key |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins |

### Frontend (`.env.local`)

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `NEXT_PUBLIC_API_URL` | Backend API base URL |

---

## Deployment

**Frontend → Vercel**
```bash
vercel --prod
# Set env vars in Vercel dashboard
```

**Backend → Railway / Render**

Set all env vars in the platform dashboard. Start command:
```bash
uvicorn main:app --host 0.0.0.0 --port $PORT
```

---

## License

MIT
