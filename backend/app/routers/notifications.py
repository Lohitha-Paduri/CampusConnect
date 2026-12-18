
from fastapi import APIRouter, Depends, HTTPException

from ..database import get_db
from ..security import get_current_user

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get("")
def get_notifications(
    db=Depends(get_db),
    user=Depends(get_current_user)
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT * FROM notifications
            WHERE user_id = %s
            ORDER BY created_at DESC
        """, (user["id"],))

        return cursor.fetchall()

    finally:
        cursor.close()


@router.patch("/{notification_id}/read")
def mark_notification_read(
    notification_id: int,
    db=Depends(get_db),
    user=Depends(get_current_user)
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT id FROM notifications
            WHERE id = %s AND user_id = %s
        """, (notification_id, user["id"]))

        notification = cursor.fetchone()

        if not notification:
            raise HTTPException(
                status_code=404,
                detail="Notification not found"
            )

        cursor.execute("""
            UPDATE notifications
            SET is_read = TRUE
            WHERE id = %s AND user_id = %s
        """, (notification_id, user["id"]))

        db.commit()

        return {"message": "Notification marked as read"}

    finally:
        cursor.close()


@router.patch("/read-all")
def mark_all_read(
    db=Depends(get_db),
    user=Depends(get_current_user)
):
    cursor = db.cursor()

    try:
        cursor.execute("""
            UPDATE notifications
            SET is_read = TRUE
            WHERE user_id = %s
        """, (user["id"],))

        db.commit()

        return {"message": "All notifications marked as read"}

    finally:
        cursor.close()


@router.delete("/{notification_id}")
def delete_notification(
    notification_id: int,
    db=Depends(get_db),
    user=Depends(get_current_user)
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            DELETE FROM notifications
            WHERE id = %s AND user_id = %s
        """, (notification_id, user["id"]))

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Notification not found"
            )

        db.commit()

        return {"message": "Notification deleted successfully"}

    finally:
        cursor.close()
