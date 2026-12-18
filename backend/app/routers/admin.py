
from fastapi import APIRouter, Depends, HTTPException

from ..database import get_db
from ..security import require_roles

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/dashboard")
def dashboard(
    db=Depends(get_db),
    admin=Depends(require_roles("ADMIN"))
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT
                (SELECT COUNT(*) FROM users WHERE role = 'STUDENT') AS total_students,
                (SELECT COUNT(*) FROM users WHERE role = 'RECRUITER') AS total_recruiters,
                (SELECT COUNT(*) FROM companies) AS total_companies,
                (SELECT COUNT(*) FROM jobs) AS total_jobs,
                (SELECT COUNT(*) FROM applications) AS total_applications,
                (SELECT COUNT(*) FROM applications
                 WHERE application_status = 'SELECTED') AS total_selected
        """)

        return cursor.fetchone()

    finally:
        cursor.close()


@router.get("/students")
def get_students(
    db=Depends(get_db),
    admin=Depends(require_roles("ADMIN"))
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT u.id, u.name, u.email, u.phone, u.is_active,
                   sp.college_name, sp.degree, sp.branch,
                   sp.cgpa, sp.graduation_year
            FROM users u
            LEFT JOIN student_profiles sp ON u.id = sp.user_id
            WHERE u.role = 'STUDENT'
            ORDER BY u.id DESC
        """)

        return cursor.fetchall()

    finally:
        cursor.close()


@router.get("/companies")
def get_companies(
    db=Depends(get_db),
    admin=Depends(require_roles("ADMIN"))
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT * FROM companies
            ORDER BY created_at DESC
        """)

        return cursor.fetchall()

    finally:
        cursor.close()


@router.get("/jobs")
def get_all_jobs(
    db=Depends(get_db),
    admin=Depends(require_roles("ADMIN"))
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT j.*, c.company_name
            FROM jobs j
            JOIN companies c ON j.company_id = c.id
            ORDER BY j.created_at DESC
        """)

        return cursor.fetchall()

    finally:
        cursor.close()


@router.get("/users")
def get_users(
    db=Depends(get_db),
    admin=Depends(require_roles("ADMIN"))
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT id, name, email, phone, role, is_active, created_at
            FROM users
            ORDER BY created_at DESC
        """)

        return cursor.fetchall()

    finally:
        cursor.close()


@router.get("/applications")
def get_all_applications(
    db=Depends(get_db),
    admin=Depends(require_roles("ADMIN"))
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT a.*, u.name AS student_name, u.email AS student_email,
                   j.job_title, j.job_type, j.recruiter_id,
                   c.company_name
            FROM applications a
            JOIN users u ON a.student_id = u.id
            JOIN jobs j ON a.job_id = j.id
            JOIN companies c ON j.company_id = c.id
            ORDER BY a.applied_at DESC
        """)

        return cursor.fetchall()

    finally:
        cursor.close()


@router.patch("/users/{user_id}/toggle")
def toggle_user(
    user_id: int,
    db=Depends(get_db),
    admin=Depends(require_roles("ADMIN"))
):
    if user_id == admin["id"]:
        raise HTTPException(
            status_code=400,
            detail="You cannot deactivate your own account"
        )

    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT id, is_active FROM users WHERE id = %s",
            (user_id,)
        )

        user = cursor.fetchone()

        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        new_status = not bool(user["is_active"])

        cursor.execute(
            "UPDATE users SET is_active = %s WHERE id = %s",
            (new_status, user_id)
        )

        db.commit()

        return {
            "message": "User status updated successfully",
            "user_id": user_id,
            "is_active": new_status
        }

    finally:
        cursor.close()


@router.get("/reports")
def get_reports(
    db=Depends(get_db),
    admin=Depends(require_roles("ADMIN"))
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT application_status, COUNT(*) AS total
            FROM applications
            GROUP BY application_status
            ORDER BY application_status
        """)

        return {
            "application_reports": cursor.fetchall()
        }

    finally:
        cursor.close()
