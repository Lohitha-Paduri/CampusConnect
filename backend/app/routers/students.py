
import os
import json

from fastapi import (
    APIRouter, Depends, HTTPException, UploadFile, File
)
from fastapi.responses import FileResponse

from ..database import get_db
from ..schemas import StudentProfileIn
from ..security import get_current_user, require_roles

router = APIRouter(prefix="/students", tags=["Students"])


@router.get("")
def get_students(
    db=Depends(get_db),
    admin=Depends(require_roles("ADMIN"))
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT u.id, u.name, u.email, u.phone,
                   sp.college_name, sp.degree, sp.branch,
                   sp.cgpa, sp.graduation_year, sp.skills
            FROM users u
            LEFT JOIN student_profiles sp ON u.id = sp.user_id
            WHERE u.role = 'STUDENT'
        """)

        students = cursor.fetchall()

        for student in students:
            if student.get("skills"):
                student["skills"] = json.loads(student["skills"]) if isinstance(student["skills"], str) else student["skills"]

        return students

    finally:
        cursor.close()


@router.get("/me")
def get_my_profile(
    db=Depends(get_db),
    user=Depends(require_roles("STUDENT"))
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT * FROM student_profiles WHERE user_id = %s",
            (user["id"],)
        )

        profile = cursor.fetchone()

        if not profile:
            return {"message": "Student profile not created yet"}

        if profile.get("skills") and isinstance(profile["skills"], str):
            profile["skills"] = json.loads(profile["skills"])

        return profile

    finally:
        cursor.close()


@router.put("/me")
def update_my_profile(
    data: StudentProfileIn,
    db=Depends(get_db),
    user=Depends(require_roles("STUDENT"))
):
    cursor = db.cursor(dictionary=True)

    try:
        skills = json.dumps(data.skills)

        cursor.execute(
            "SELECT id FROM student_profiles WHERE user_id = %s",
            (user["id"],)
        )

        existing = cursor.fetchone()

        if existing:
            cursor.execute("""
                UPDATE student_profiles
                SET college_name = %s,
                    degree = %s,
                    branch = %s,
                    cgpa = %s,
                    graduation_year = %s,
                    skills = %s
                WHERE user_id = %s
            """, (
                data.college_name,
                data.degree,
                data.branch,
                data.cgpa,
                data.graduation_year,
                skills,
                user["id"]
            ))

        else:
            cursor.execute("""
                INSERT INTO student_profiles
                (user_id, college_name, degree, branch,
                 cgpa, graduation_year, skills)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
            """, (
                user["id"],
                data.college_name,
                data.degree,
                data.branch,
                data.cgpa,
                data.graduation_year,
                skills
            ))

        db.commit()

        return {"message": "Student profile saved successfully"}

    finally:
        cursor.close()


@router.get("/{student_id}")
def get_student(
    student_id: int,
    db=Depends(get_db),
    user=Depends(get_current_user)
):
    if user["role"] not in ["ADMIN", "RECRUITER"] and user["id"] != student_id:
        raise HTTPException(status_code=403, detail="Access denied")

    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT u.id, u.name, u.email, u.phone,
                   sp.college_name, sp.degree, sp.branch,
                   sp.cgpa, sp.graduation_year, sp.skills,
                   sp.resume_file_path
            FROM users u
            LEFT JOIN student_profiles sp ON u.id = sp.user_id
            WHERE u.id = %s AND u.role = 'STUDENT'
        """, (student_id,))

        student = cursor.fetchone()

        if not student:
            raise HTTPException(status_code=404, detail="Student not found")

        if student.get("skills") and isinstance(student["skills"], str):
            student["skills"] = json.loads(student["skills"])

        return student

    finally:
        cursor.close()


@router.post("/resume")
async def upload_resume(
    file: UploadFile = File(...),
    db=Depends(get_db),
    user=Depends(require_roles("STUDENT"))
):
    allowed_extensions = [".pdf", ".doc", ".docx"]
    extension = os.path.splitext(file.filename)[1].lower()

    if extension not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail="Only PDF, DOC and DOCX files are allowed"
        )

    os.makedirs("uploads", exist_ok=True)

    file_path = os.path.join(
        "uploads",
        f"student_{user['id']}{extension}"
    )

    content = await file.read()

    with open(file_path, "wb") as output:
        output.write(content)

    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT id FROM student_profiles WHERE user_id = %s",
            (user["id"],)
        )

        profile = cursor.fetchone()

        if not profile:
            raise HTTPException(
                status_code=400,
                detail="Create your student profile before uploading a resume"
            )

        cursor.execute("""
            UPDATE student_profiles
            SET resume_file_path = %s
            WHERE user_id = %s
        """, (file_path, user["id"]))

        db.commit()

        return {
            "message": "Resume uploaded successfully",
            "file_path": file_path
        }

    finally:
        cursor.close()


@router.get("/{student_id}/resume")
def download_resume(
    student_id: int,
    db=Depends(get_db),
    user=Depends(get_current_user)
):
    if user["role"] not in ["ADMIN", "RECRUITER"] and user["id"] != student_id:
        raise HTTPException(status_code=403, detail="Access denied")

    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT resume_file_path FROM student_profiles WHERE user_id = %s",
            (student_id,)
        )

        result = cursor.fetchone()

        if not result or not result["resume_file_path"]:
            raise HTTPException(status_code=404, detail="Resume not found")

        path = result["resume_file_path"]

        if not os.path.exists(path):
            raise HTTPException(status_code=404, detail="Resume file missing")

        return FileResponse(path)

    finally:
        cursor.close()
