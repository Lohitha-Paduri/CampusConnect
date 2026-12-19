
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .models import create_tables

from .routers import (
    auth,
    students,
    companies,
    jobs,
    applications,
    interviews,
    admin,
    notifications,
    ai
)


# ========================================
# FASTAPI APPLICATION
# ========================================

app = FastAPI(
    title="Campus Placement & Internship Management System",
    description="API for managing students, companies, jobs, applications and interviews",
    version="1.0.0"
)



# ========================================
# CORS CONFIGURATION
# ========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "https://campusconnect-pi-two.vercel.app",
        "https://campusconnect-cvytxy6zf-lohitha19.vercel.app",
    ],
    allow_origin_regex=r"https://campusconnect-[a-z0-9-]+-lohitha19\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



# ========================================
# CREATE UPLOADS FOLDER
# ========================================

os.makedirs("uploads", exist_ok=True)


# ========================================
# SERVE UPLOADED FILES
# ========================================

app.mount(
    "/uploads",
    StaticFiles(directory="uploads"),
    name="uploads"
)


# ========================================
# INCLUDE API ROUTERS
# ========================================

app.include_router(auth.router)
app.include_router(students.router)
app.include_router(companies.router)
app.include_router(jobs.router)
app.include_router(applications.router)
app.include_router(interviews.router)
app.include_router(admin.router)
app.include_router(notifications.router)
app.include_router(ai.router)


# ========================================
# DATABASE STARTUP
# ========================================

@app.on_event("startup")
def startup():
    create_tables()


# ========================================
# HOME API
# ========================================

@app.get("/")
def home():
    return {
        "message": "Welcome to Campus Placement & Internship Management System",
        "status": "Running"
    }


# ========================================
# HEALTH CHECK API
# ========================================

@app.get("/health")
def health_check():
    return {
        "status": "Healthy",
        "database": "Check database connection separately"
    }
