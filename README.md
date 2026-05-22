Team Task Manager

A full-stack web app to manage your team's projects and tasks. Built with React, Node.js, and MongoDB.

---

## What does it do?

- Team members can sign up and log in
- Admins can create projects and add people to them
- Anyone can create tasks, assign them to team members, and track progress
- Dashboard shows you what's pending, completed, and overdue
- Two roles — Admin (full control) and Member (view + work on assigned stuff)

---

## Tech Used

- **Frontend** — React, Tailwind CSS, React Router, Axios, Recharts
- **Backend** — Node.js, Express
- **Database** — MongoDB with Mongoose
- **Auth** — JWT tokens + bcrypt for passwords

---

## How to run it locally

You'll need Node.js (v18+) and MongoDB installed on your machine.

**1. Clone the repo**
```
git clone https://github.com/your-username/team-task-manager.git
cd team-task-manager
```

**2. Setup backend**
```
cd backend
npm install
```

Create a `.env` file inside the backend folder with this content:
```
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/team-task-manager
JWT_SECRET=anyrandomsecretstring
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Start the backend:
```
npm run dev
```

**3. Add demo data (optional)**
```
npm run seed
```

**4. Setup frontend** (open a new terminal)
```
cd frontend
npm install
npm run dev
```

Open your browser and go to `http://localhost:5173`

---

## Login credentials (after seeding)

| Role   | Email                   | Password  |
|--------|-------------------------|-----------|
| Admin  | admin@taskmanager.com   | Admin123  |
| Member | bob@taskmanager.com     | Member123 |
| Member | carol@taskmanager.com   | Member123 |

---

## Folder structure

```
team-task-manager/
├── backend/
│   ├── config/        → database connection
│   ├── controllers/   → all the logic for each route
│   ├── middleware/    → auth check, error handling
│   ├── models/        → MongoDB schemas (User, Project, Task)
│   ├── routes/        → API route definitions
│   ├── validators/    → input validation rules
│   └── server.js      → app entry point
│
└── frontend/
    └── src/
        ├── api/       → axios setup + all API calls
        ├── components/→ reusable UI pieces
        ├── context/   → login state (AuthContext)
        ├── pages/     → each screen/page
        └── utils/     → helper functions
```

---

## API routes

| Method | Route | Who can use it |
|--------|-------|----------------|
| POST | /api/v1/auth/register | Anyone |
| POST | /api/v1/auth/login | Anyone |
| GET | /api/v1/auth/me | Logged in users |
| GET/POST | /api/v1/projects | Logged in users |
| PATCH/DELETE | /api/v1/projects/:id | Admins |
| POST | /api/v1/projects/:id/members | Admins |
| GET/POST | /api/v1/tasks | Logged in users |
| PATCH/DELETE | /api/v1/tasks/:id | Logged in users |
| GET | /api/v1/tasks/my-tasks | Logged in users |
| GET | /api/v1/dashboard | Logged in users |
| GET | /api/v1/users | Admins only |
