# Campus Placement & Internship Management System (CampusConnect)

A full-stack campus placement portal with three role-based workspaces:

- **Student:** academic profile, resume, job discovery, eligibility, applications, interview schedules and notifications.
- **Recruiter:** company registration, approval tracking, job management, applicant review, resume downloads, interview scheduling and notifications.
- **Admin:** platform dashboard, student directory, user activation/deactivation, company approvals, job oversight, application monitoring, interviews and placement reports.

## Technology

- Frontend: React 18, Vite, React Router, Axios, Bootstrap and lucide-react
- Backend: FastAPI, Python, MySQL Connector/Python
- Database: MySQL
- Authentication: JWT bearer tokens and bcrypt password hashing

## 1. MySQL setup

1. Start MySQL Server.
2. Create the database:
   ```sql
   CREATE DATABASE campus_placement_db;
   ```
3. The FastAPI startup process creates the required tables automatically.

The SQL reference file is available at `database/schema.sql` if you want to inspect the table structure.

## 2. Backend setup (Windows PowerShell)

Open a terminal in the project root:

```powershell
cd backend
py -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Open `backend/.env` and set your local MySQL password in `DB_PASSWORD`. Set a long, unique value for `SECRET_KEY`. Do not share the `.env` file or commit it to Git.

Start the API:

```powershell
uvicorn app.main:app --reload
```

Swagger UI: http://127.0.0.1:8000/docs

## 3. Frontend setup

Open a second terminal in the project root:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Frontend: http://localhost:5173

The frontend API address can be changed with `VITE_API_URL` in `frontend/.env`.

## 4. Run both parts from the project root

After installing the backend and frontend dependencies and creating both `.env` files, open a terminal at the project root and run:

```powershell
npm install
npm run dev
```

This starts FastAPI and Vite together using the root `package.json` script.

## 5. Create the first administrator

Public registration intentionally supports only STUDENT and RECRUITER. To create the first administrator for a development project:

1. Register a normal account.
2. Run this SQL in MySQL Workbench, replacing the email with that account's email:

   ```sql
   USE campus_placement_db;
   UPDATE users SET role = 'ADMIN' WHERE email = 'your-email@example.com';
   ```

3. Sign out and sign in again so the new JWT contains the updated account role.

Never expose administrator registration publicly.

## Role workflows

### Student
Register → complete academic profile → upload resume → browse eligible jobs → apply → track application status → attend scheduled interviews.

### Recruiter
Register → submit company profile → wait for admin approval → create job openings → review applicants and resumes → update application status → schedule or reschedule interviews.

### Admin
Sign in with the administrator account → review company registrations → manage users and student records → monitor jobs and applications → review interviews → view placement reports.

## Important security note

This is a learning/portfolio project, not a production-hardened recruitment system. Use a private `.env` file for credentials, rotate any database password that was previously hardcoded or shared, and do not upload real student resumes or personal data to public repositories. Before production, add stronger validation, audit logs, rate limiting, email verification, password reset, HTTPS and protected file storage.
