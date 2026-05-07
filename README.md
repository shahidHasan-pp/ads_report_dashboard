# RTV AdTech Payout Dashboard

A full-stack AdTech analytics dashboard built with **FastAPI + React + PostgreSQL**.

## Features
- 🔐 User registration & JWT login
- 📤 CSV upload with duplicate detection
- 📊 KPI summary cards (Requests, Impressions, Earning, Viewability, Clicks, CTR)
- 📈 Daily trend chart (Recharts)
- 📋 Date-wise data table with pagination
- 🔍 Filter by date range and App name

---

## Prerequisites
- Python 3.11+
- Node.js 18+
- PostgreSQL 15+

---

## 1. Database Setup

```sql
CREATE DATABASE rtv_dashboard;
```

---

## 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate        # Windows

# Install dependencies
pip install -r requirements.txt

# Configure environment
# Edit .env → set your PostgreSQL credentials

# Run the server (auto-creates tables on startup)
uvicorn app.main:app --reload --port 8000
```

API docs available at: http://localhost:8000/docs

---

## 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

App runs at: http://localhost:5173

---

## CSV Format

The uploaded CSV must match the structure of the sample file:
`Date, App, Requests, Impressions, Impression (80%), Earning, Impression (20%), Earning, Viewability Rate (%), Click, Ctr %`

"Total" rows and duplicates are automatically skipped.

---

## Environment Variables (`backend/.env`)

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL async connection string |
| `SECRET_KEY` | JWT signing secret (min 32 chars) |
| `ALGORITHM` | JWT algorithm (default: HS256) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token TTL (default: 1440 = 24h) |
