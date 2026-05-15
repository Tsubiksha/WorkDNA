# Workspace OS

Professional Role-Based Workforce and Task Management Platform.

## Demo Accounts

- Admin: `admin@workdna.ai` / `admin123`
- Manager: `manager@workdna.ai` / `manager123`
- Employee: `nisha@workdna.ai` / `employee123`

## Backend

```bash
cd WorkDNA-AI/backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

The Flask API runs at `http://localhost:8080`. The SQLite database is created automatically and seeded on first run.

## Frontend

```bash
cd WorkDNA-AI/frontend
npm install
npm run dev
```

The React app runs at `http://localhost:5173` and connects to the Flask API through `src/api.js`.

## Included Features

- JWT login/register and role-based routing.
- Admin, manager, and employee dashboards.
- User, department, task, and sprint progress workflows.
- Recharts pie and bar visualizations for organization analytics.
