
from fastapi import APIRouter, Depends, HTTPException

from ..database import get_db
from ..schemas import InterviewIn, InterviewStatusIn
from ..security import get_current_user, require_roles

router = APIRouter(prefix="/interviews", tags=["Interviews"])


@router.post("")
def schedule_interview(
    data: InterviewIn,
    db=Depends(get_db),
    user=Depends(get_current_user)
):
    if user["role"] not in ["RECRUITER", "ADMIN"]:
        raise HTTPException(status_code=403, detail="Access denied")

    if data.interview_mode not in ["ONLINE", "OFFLINE"]:
        raise HTTPException(status_code=400, detail="Invalid interview mode")

    if data.interview_mode == "ONLINE" and not data.meeting_link:
        raise HTTPException(status_code=400, detail="Meeting link is required for online interviews")

    if data.interview_mode == "OFFLINE" and not data.interview_location:
        raise HTTPException(status_code=400, detail="Interview location is required for offline interviews")

    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT a.id, a.student_id, j.recruiter_id
            FROM applications a
            JOIN jobs j ON a.job_id = j.id
            WHERE a.id = %s
        """, (data.application_id,))

        application = cursor.fetchone()

        if not application:
            raise HTTPException(status_code=404, detail="Application not found")

        if user["role"] != "ADMIN" and application["recruiter_id"] != user["id"]:
            raise HTTPException(status_code=403, detail="You cannot schedule interviews for this application")

        cursor.execute("""
            INSERT INTO interviews (
                application_id, interview_round, interview_date,
                interview_mode, meeting_link, interview_location
            )
            VALUES (%s, %s, %s, %s, %s, %s)
        """, (
            data.application_id,
            data.interview_round,
            data.interview_date,
            data.interview_mode,
            data.meeting_link,
            data.interview_location
        ))

        interview_id = cursor.lastrowid

        cursor.execute("""
            INSERT INTO notifications (user_id, title, message)
            VALUES (%s, %s, %s)
        """, (
            application["student_id"],
            "Interview Scheduled",
            f"Your interview is scheduled for {data.interview_date}"
        ))

        db.commit()

        return {
            "message": "Interview scheduled successfully",
            "interview_id": interview_id
        }

    finally:
        cursor.close()


@router.get("/my")
def get_my_interviews(
    db=Depends(get_db),
    user=Depends(get_current_user)
):
    cursor = db.cursor(dictionary=True)

    try:
        if user["role"] == "STUDENT":
            condition = "a.student_id = %s"
            params = (user["id"],)

        elif user["role"] == "RECRUITER":
            condition = "j.recruiter_id = %s"
            params = (user["id"],)

        elif user["role"] == "ADMIN":
            condition = "1 = 1"
            params = ()

        else:
            raise HTTPException(status_code=403, detail="Access denied")

        cursor.execute(f"""
            SELECT i.*, a.student_id, u.name AS student_name,
                   j.job_title, c.company_name
            FROM interviews i
            JOIN applications a ON i.application_id = a.id
            JOIN users u ON a.student_id = u.id
            JOIN jobs j ON a.job_id = j.id
            JOIN companies c ON j.company_id = c.id
            WHERE {condition}
            ORDER BY i.interview_date DESC
        """, params)

        return cursor.fetchall()

    finally:
        cursor.close()


@router.get("/{interview_id}")
def get_interview(
    interview_id: int,
    db=Depends(get_db),
    user=Depends(get_current_user)
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT i.*, a.student_id, j.recruiter_id
            FROM interviews i
            JOIN applications a ON i.application_id = a.id
            JOIN jobs j ON a.job_id = j.id
            WHERE i.id = %s
        """, (interview_id,))

        interview = cursor.fetchone()

        if not interview:
            raise HTTPException(status_code=404, detail="Interview not found")

        allowed = (
            user["role"] == "ADMIN"
            or interview["student_id"] == user["id"]
            or interview["recruiter_id"] == user["id"]
        )

        if not allowed:
            raise HTTPException(status_code=403, detail="Access denied")

        return interview

    finally:
        cursor.close()


@router.put("/{interview_id}")
def update_interview(
    interview_id: int,
    data: InterviewIn,
    db=Depends(get_db),
    user=Depends(get_current_user)
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT i.id, j.recruiter_id, a.student_id
            FROM interviews i
            JOIN applications a ON i.application_id = a.id
            JOIN jobs j ON a.job_id = j.id
            WHERE i.id = %s
        """, (interview_id,))

        interview = cursor.fetchone()

        if not interview:
            raise HTTPException(status_code=404, detail="Interview not found")

        if user["role"] != "ADMIN" and (
            user["role"] != "RECRUITER"
            or interview["recruiter_id"] != user["id"]
        ):
            raise HTTPException(status_code=403, detail="Access denied")

        cursor.execute("""
            UPDATE interviews
            SET application_id = %s,
                interview_round = %s,
                interview_date = %s,
                interview_mode = %s,
                meeting_link = %s,
                interview_location = %s
            WHERE id = %s
        """, (
            data.application_id,
            data.interview_round,
            data.interview_date,
            data.interview_mode,
            data.meeting_link,
            data.interview_location,
            interview_id
        ))

        cursor.execute("""
            INSERT INTO notifications (user_id, title, message)
            VALUES (%s, %s, %s)
        """, (
            interview["student_id"],
            "Interview rescheduled",
            f"Your interview details for {data.interview_round or 'the interview'} have been updated."
        ))

        db.commit()

        return {"message": "Interview updated successfully"}

    finally:
        cursor.close()


@router.patch("/{interview_id}/status")
def update_interview_status(
    interview_id: int,
    data: InterviewStatusIn,
    db=Depends(get_db),
    user=Depends(get_current_user)
):
    valid_statuses = ["SCHEDULED", "COMPLETED", "CANCELLED"]

    if data.status not in valid_statuses:
        raise HTTPException(status_code=400, detail="Invalid interview status")

    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT i.id, j.recruiter_id, a.student_id
            FROM interviews i
            JOIN applications a ON i.application_id = a.id
            JOIN jobs j ON a.job_id = j.id
            WHERE i.id = %s
        """, (interview_id,))

        interview = cursor.fetchone()

        if not interview:
            raise HTTPException(status_code=404, detail="Interview not found")

        if user["role"] != "ADMIN" and (
            user["role"] != "RECRUITER"
            or interview["recruiter_id"] != user["id"]
        ):
            raise HTTPException(status_code=403, detail="Access denied")

        cursor.execute("""
            UPDATE interviews
            SET interview_status = %s, feedback = %s
            WHERE id = %s
        """, (data.status, data.feedback, interview_id))

        cursor.execute("""
            INSERT INTO notifications (user_id, title, message)
            VALUES (%s, %s, %s)
        """, (
            interview["student_id"],
            "Interview Updated",
            f"Your interview status is now {data.status}"
        ))

        db.commit()

        return {
            "message": "Interview status updated",
            "status": data.status
        }

    finally:
        cursor.close()


@router.delete("/{interview_id}")
def cancel_interview(
    interview_id: int,
    db=Depends(get_db),
    user=Depends(get_current_user)
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT i.id, j.recruiter_id, a.student_id
            FROM interviews i
            JOIN applications a ON i.application_id = a.id
            JOIN jobs j ON a.job_id = j.id
            WHERE i.id = %s
        """, (interview_id,))

        interview = cursor.fetchone()

        if not interview:
            raise HTTPException(status_code=404, detail="Interview not found")

        if user["role"] != "ADMIN" and (
            user["role"] != "RECRUITER"
            or interview["recruiter_id"] != user["id"]
        ):
            raise HTTPException(status_code=403, detail="Access denied")

        cursor.execute(
            "UPDATE interviews SET interview_status = 'CANCELLED' WHERE id = %s",
            (interview_id,)
        )

        cursor.execute("""
            INSERT INTO notifications (user_id, title, message)
            VALUES (%s, %s, %s)
        """, (
            interview["student_id"],
            "Interview cancelled",
            "Your scheduled interview has been cancelled."
        ))

        db.commit()

        return {"message": "Interview cancelled successfully"}

    finally:
        cursor.close()
