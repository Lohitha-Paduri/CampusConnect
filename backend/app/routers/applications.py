
from fastapi import APIRouter, Depends, HTTPException
from datetime import date
import json

from ..database import get_db
from ..schemas import ApplicationStatusIn
from ..security import get_current_user, require_roles

router = APIRouter(prefix="/applications", tags=["Applications"])


# STUDENT: Apply for a job
@router.post("")
def apply_for_job(
    data: dict,
    db=Depends(get_db),
    user=Depends(require_roles("STUDENT"))
):
    job_id = data.get("job_id")

    if not job_id:
        raise HTTPException(status_code=400, detail="job_id is required")

    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT * FROM student_profiles WHERE user_id = %s",
            (user["id"],)
        )
        profile = cursor.fetchone()

        if not profile:
            raise HTTPException(
                status_code=400,
                detail="Create your student profile first"
            )

        cursor.execute(
            "SELECT * FROM jobs WHERE id = %s AND status = 'ACTIVE'",
            (job_id,)
        )
        job = cursor.fetchone()

        if not job:
            raise HTTPException(
                status_code=404,
                detail="Active job not found"
            )

        if (
            job["application_deadline"]
            and job["application_deadline"] < date.today()
        ):
            raise HTTPException(
                status_code=400,
                detail="Application deadline has passed"
            )

        if (profile["cgpa"] or 0) < float(job["minimum_cgpa"] or 0):
            raise HTTPException(
                status_code=400,
                detail="You do not meet the CGPA requirement"
            )

        if (
            job["eligible_graduation_year"]
            and profile["graduation_year"] != job["eligible_graduation_year"]
        ):
            raise HTTPException(
                status_code=400,
                detail="You are not eligible for this graduation year"
            )

        branches = job["eligible_branches"]

        if isinstance(branches, str):
            branches = json.loads(branches)

        if branches and (
            (profile["branch"] or "").strip().lower()
            not in [branch.strip().lower() for branch in branches]
        ):
            raise HTTPException(
                status_code=400,
                detail="Your branch is not eligible"
            )

        cursor.execute(
            """
            SELECT id FROM applications
            WHERE student_id = %s AND job_id = %s
            """,
            (user["id"], job_id)
        )

        if cursor.fetchone():
            raise HTTPException(
                status_code=400,
                detail="Already applied for this job"
            )

        cursor.execute(
            """
            INSERT INTO applications (student_id, job_id)
            VALUES (%s, %s)
            """,
            (user["id"], job_id)
        )

        application_id = cursor.lastrowid

        cursor.execute(
            """
            INSERT INTO notifications (user_id, title, message)
            VALUES (%s, %s, %s)
            """,
            (
                job["recruiter_id"],
                "New job application",
                f"A student has applied for {job['job_title']}."
            )
        )

        db.commit()

        return {
            "message": "Application submitted successfully",
            "application_id": application_id
        }

    except Exception:
        db.rollback()
        raise

    finally:
        cursor.close()


# STUDENT: View my applications
@router.get("/my")
def get_my_applications(
    db=Depends(get_db),
    user=Depends(require_roles("STUDENT"))
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT
                a.*,
                j.job_title,
                j.job_type,
                c.company_name,
                j.job_location
            FROM applications a
            JOIN jobs j ON a.job_id = j.id
            JOIN companies c ON j.company_id = c.id
            WHERE a.student_id = %s
            ORDER BY a.applied_at DESC
            """,
            (user["id"],)
        )

        return cursor.fetchall()

    finally:
        cursor.close()


# RECRUITER / ADMIN: View applicants for a job
@router.get("/job/{job_id}")
def get_job_applications(
    job_id: int,
    db=Depends(get_db),
    user=Depends(get_current_user)
):
    cursor = db.cursor(dictionary=True)

    try:
        # Check whether the job exists
        cursor.execute(
            """
            SELECT id, recruiter_id
            FROM jobs
            WHERE id = %s
            """,
            (job_id,)
        )

        job = cursor.fetchone()

        if not job:
            raise HTTPException(
                status_code=404,
                detail="Job not found"
            )

        # Only the job owner or admin can view applicants
        if (
            user["role"] != "ADMIN"
            and job["recruiter_id"] != user["id"]
        ):
            raise HTTPException(
                status_code=403,
                detail="Access denied. This job does not belong to your account."
            )

        # Fetch applicants and their student profile details
        cursor.execute(
            """
            SELECT
                a.*,
                u.name AS name,
                u.email AS email,
                sp.college_name AS college_name,
                sp.branch AS branch,
                sp.cgpa AS cgpa,
                sp.graduation_year AS graduation_year,
                sp.skills AS skills
            FROM applications a
            JOIN users u ON a.student_id = u.id
            LEFT JOIN student_profiles sp ON a.student_id = sp.user_id
            WHERE a.job_id = %s
            ORDER BY a.applied_at DESC
            """,
            (job_id,)
        )

        applicants = cursor.fetchall()

        # Convert JSON skills into a Python list when necessary
        for applicant in applicants:
            skills = applicant.get("skills")

            if isinstance(skills, str):
                try:
                    applicant["skills"] = json.loads(skills)
                except (ValueError, TypeError):
                    applicant["skills"] = skills

        return applicants

    finally:
        cursor.close()


# STUDENT / RECRUITER / ADMIN: View one application
@router.get("/{application_id}")
def get_application(
    application_id: int,
    db=Depends(get_db),
    user=Depends(get_current_user)
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT
                a.*,
                j.job_title,
                j.recruiter_id,
                u.name AS student_name,
                u.email AS student_email
            FROM applications a
            JOIN jobs j ON a.job_id = j.id
            JOIN users u ON a.student_id = u.id
            WHERE a.id = %s
            """,
            (application_id,)
        )

        application = cursor.fetchone()

        if not application:
            raise HTTPException(
                status_code=404,
                detail="Application not found"
            )

        allowed = (
            user["role"] == "ADMIN"
            or application["student_id"] == user["id"]
            or application["recruiter_id"] == user["id"]
        )

        if not allowed:
            raise HTTPException(
                status_code=403,
                detail="Access denied"
            )

        return application

    finally:
        cursor.close()


# RECRUITER / ADMIN: Update application status
@router.patch("/{application_id}/status")
def update_application_status(
    application_id: int,
    data: ApplicationStatusIn,
    db=Depends(get_db),
    user=Depends(get_current_user)
):
    valid_statuses = [
        "UNDER_REVIEW",
        "SHORTLISTED",
        "REJECTED",
        "SELECTED"
    ]

    if data.status not in valid_statuses:
        raise HTTPException(
            status_code=400,
            detail="Invalid application status"
        )

    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT a.*, j.recruiter_id
            FROM applications a
            JOIN jobs j ON a.job_id = j.id
            WHERE a.id = %s
            """,
            (application_id,)
        )

        application = cursor.fetchone()

        if not application:
            raise HTTPException(
                status_code=404,
                detail="Application not found"
            )

        if (
            user["role"] != "ADMIN"
            and application["recruiter_id"] != user["id"]
        ):
            raise HTTPException(
                status_code=403,
                detail="Access denied"
            )

        cursor.execute(
            """
            UPDATE applications
            SET application_status = %s
            WHERE id = %s
            """,
            (data.status, application_id)
        )

        cursor.execute(
            """
            INSERT INTO notifications (user_id, title, message)
            VALUES (%s, %s, %s)
            """,
            (
                application["student_id"],
                "Application Status Updated",
                f"Your application status is now {data.status}"
            )
        )

        db.commit()

        return {
            "message": "Application status updated",
            "status": data.status
        }

    except Exception:
        db.rollback()
        raise

    finally:
        cursor.close()


# STUDENT: Withdraw application
@router.delete("/{application_id}")
def withdraw_application(
    application_id: int,
    db=Depends(get_db),
    user=Depends(require_roles("STUDENT"))
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT *
            FROM applications
            WHERE id = %s AND student_id = %s
            """,
            (application_id, user["id"])
        )

        application = cursor.fetchone()

        if not application:
            raise HTTPException(
                status_code=404,
                detail="Application not found"
            )

        if application["application_status"] in ["SELECTED", "REJECTED"]:
            raise HTTPException(
                status_code=400,
                detail="Cannot withdraw this application"
            )

        cursor.execute(
            "DELETE FROM applications WHERE id = %s",
            (application_id,)
        )

        db.commit()

        return {
            "message": "Application withdrawn successfully"
        }

    except Exception:
        db.rollback()
        raise

    finally:
        cursor.close()
