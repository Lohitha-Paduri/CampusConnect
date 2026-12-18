
import json

from fastapi import APIRouter, Depends, HTTPException

from ..database import get_db
from ..schemas import JobIn
from ..security import get_current_user, require_roles

router = APIRouter(prefix="/jobs", tags=["Jobs"])


def parse_json_fields(job):
    for field in ["required_skills", "eligible_branches"]:
        if job.get(field) and isinstance(job[field], str):
            job[field] = json.loads(job[field])
    return job


@router.post("")
def create_job(
    data: JobIn,
    db=Depends(get_db),
    user=Depends(require_roles("RECRUITER"))
):
    if data.job_type not in ["FULL_TIME", "INTERNSHIP", "PART_TIME"]:
        raise HTTPException(status_code=400, detail="Invalid job type")

    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT id FROM companies
            WHERE id = %s AND created_by = %s
            AND approval_status = 'APPROVED'
        """, (data.company_id, user["id"]))

        company = cursor.fetchone()

        if not company:
            raise HTTPException(
                status_code=403,
                detail="Company not found or not approved"
            )

        cursor.execute("""
            INSERT INTO jobs (
                company_id, recruiter_id, job_title, job_type,
                job_description, required_skills, eligible_branches,
                minimum_cgpa, eligible_graduation_year,
                salary_min, salary_max, job_location,
                application_deadline
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            data.company_id,
            user["id"],
            data.job_title,
            data.job_type,
            data.job_description,
            json.dumps(data.required_skills),
            json.dumps(data.eligible_branches),
            data.minimum_cgpa,
            data.eligible_graduation_year,
            data.salary_min,
            data.salary_max,
            data.job_location,
            data.application_deadline
        ))

        db.commit()

        return {
            "message": "Job created successfully",
            "job_id": cursor.lastrowid
        }

    finally:
        cursor.close()


@router.get("")
def get_jobs(
    search: str = None,
    job_type: str = None,
    db=Depends(get_db)
):
    cursor = db.cursor(dictionary=True)

    try:
        query = """
            SELECT j.*, c.company_name, c.location AS company_location
            FROM jobs j
            JOIN companies c ON j.company_id = c.id
            WHERE j.status = 'ACTIVE'
        """

        params = []

        if search:
            query += " AND (j.job_title LIKE %s OR j.job_description LIKE %s)"
            params.extend([f"%{search}%", f"%{search}%"])

        if job_type:
            query += " AND j.job_type = %s"
            params.append(job_type)

        query += " ORDER BY j.created_at DESC"

        cursor.execute(query, tuple(params))

        jobs = cursor.fetchall()

        return [parse_json_fields(job) for job in jobs]

    finally:
        cursor.close()


@router.get("/eligible")
def get_eligible_jobs(
    db=Depends(get_db),
    user=Depends(require_roles("STUDENT"))
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT * FROM student_profiles
            WHERE user_id = %s
        """, (user["id"],))

        profile = cursor.fetchone()

        if not profile:
            raise HTTPException(
                status_code=400,
                detail="Create your student profile first"
            )

        cursor.execute("""
            SELECT j.*, c.company_name
            FROM jobs j
            JOIN companies c ON j.company_id = c.id
            WHERE j.status = 'ACTIVE'
              AND j.minimum_cgpa <= %s
              AND (j.eligible_graduation_year IS NULL
                   OR j.eligible_graduation_year = %s)
              AND (j.application_deadline IS NULL
                   OR j.application_deadline >= CURDATE())
            ORDER BY j.created_at DESC
        """, (
            profile["cgpa"] or 0,
            profile["graduation_year"]
        ))

        jobs = cursor.fetchall()

        student_branch = (profile["branch"] or "").strip().lower()
        eligible = []

        for job in jobs:
            job = parse_json_fields(job)
            branches = job.get("eligible_branches") or []

            if not branches or student_branch in [
                branch.strip().lower() for branch in branches
            ]:
                eligible.append(job)

        return eligible

    finally:
        cursor.close()


@router.get("/mine")
def get_my_jobs(
    search: str = None,
    job_type: str = None,
    db=Depends(get_db),
    user=Depends(require_roles("RECRUITER"))
):
    cursor = db.cursor(dictionary=True)

    try:
        query = """
            SELECT j.*, c.company_name, c.location AS company_location
            FROM jobs j
            JOIN companies c ON j.company_id = c.id
            WHERE j.recruiter_id = %s
        """
        params = [user["id"]]

        if search:
            query += " AND (j.job_title LIKE %s OR j.job_description LIKE %s)"
            params.extend([f"%{search}%", f"%{search}%"])

        if job_type:
            query += " AND j.job_type = %s"
            params.append(job_type)

        query += " ORDER BY j.created_at DESC"
        cursor.execute(query, tuple(params))
        jobs = cursor.fetchall()
        return [parse_json_fields(job) for job in jobs]

    finally:
        cursor.close()


@router.get("/{job_id}")
def get_job(job_id: int, db=Depends(get_db)):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT j.*, c.company_name, c.location AS company_location
            FROM jobs j
            JOIN companies c ON j.company_id = c.id
            WHERE j.id = %s
        """, (job_id,))

        job = cursor.fetchone()

        if not job:
            raise HTTPException(status_code=404, detail="Job not found")

        return parse_json_fields(job)

    finally:
        cursor.close()


@router.put("/{job_id}")
def update_job(
    job_id: int,
    data: JobIn,
    db=Depends(get_db),
    user=Depends(get_current_user)
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT * FROM jobs WHERE id = %s",
            (job_id,)
        )

        job = cursor.fetchone()

        if not job:
            raise HTTPException(status_code=404, detail="Job not found")

        if user["role"] != "ADMIN" and job["recruiter_id"] != user["id"]:
            raise HTTPException(status_code=403, detail="Access denied")

        cursor.execute("""
            UPDATE jobs SET
                company_id = %s,
                job_title = %s,
                job_type = %s,
                job_description = %s,
                required_skills = %s,
                eligible_branches = %s,
                minimum_cgpa = %s,
                eligible_graduation_year = %s,
                salary_min = %s,
                salary_max = %s,
                job_location = %s,
                application_deadline = %s
            WHERE id = %s
        """, (
            data.company_id,
            data.job_title,
            data.job_type,
            data.job_description,
            json.dumps(data.required_skills),
            json.dumps(data.eligible_branches),
            data.minimum_cgpa,
            data.eligible_graduation_year,
            data.salary_min,
            data.salary_max,
            data.job_location,
            data.application_deadline,
            job_id
        ))

        db.commit()

        return {"message": "Job updated successfully"}

    finally:
        cursor.close()


@router.delete("/{job_id}")
def delete_job(
    job_id: int,
    db=Depends(get_db),
    user=Depends(get_current_user)
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT * FROM jobs WHERE id = %s",
            (job_id,)
        )

        job = cursor.fetchone()

        if not job:
            raise HTTPException(status_code=404, detail="Job not found")

        if user["role"] != "ADMIN" and job["recruiter_id"] != user["id"]:
            raise HTTPException(status_code=403, detail="Access denied")

        cursor.execute(
            "DELETE FROM jobs WHERE id = %s",
            (job_id,)
        )

        db.commit()

        return {"message": "Job deleted successfully"}

    finally:
        cursor.close()


@router.patch("/{job_id}/toggle")
def toggle_job(
    job_id: int,
    db=Depends(get_db),
    user=Depends(get_current_user)
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT * FROM jobs WHERE id = %s",
            (job_id,)
        )

        job = cursor.fetchone()

        if not job:
            raise HTTPException(status_code=404, detail="Job not found")

        if user["role"] != "ADMIN" and job["recruiter_id"] != user["id"]:
            raise HTTPException(status_code=403, detail="Access denied")

        new_status = "INACTIVE" if job["status"] == "ACTIVE" else "ACTIVE"

        cursor.execute(
            "UPDATE jobs SET status = %s WHERE id = %s",
            (new_status, job_id)
        )

        db.commit()

        return {
            "message": "Job status updated",
            "status": new_status
        }

    finally:
        cursor.close()
