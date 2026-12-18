
from fastapi import APIRouter, Depends, HTTPException

from ..database import get_db
from ..schemas import CompanyIn
from ..security import get_current_user, require_roles

router = APIRouter(prefix="/companies", tags=["Companies"])


# =====================================
# CREATE COMPANY
# =====================================

@router.post("")
def create_company(
    data: CompanyIn,
    db=Depends(get_db),
    user=Depends(require_roles("RECRUITER"))
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT id, company_id
            FROM recruiter_profiles
            WHERE user_id = %s
            """,
            (user["id"],)
        )

        recruiter = cursor.fetchone()

        if recruiter and recruiter["company_id"]:
            raise HTTPException(
                status_code=400,
                detail="You have already registered a company"
            )

        cursor.execute(
            """
            INSERT INTO companies
            (
                company_name,
                email,
                website,
                description,
                industry,
                location,
                created_by
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            """,
            (
                data.company_name,
                data.email,
                data.website,
                data.description,
                data.industry,
                data.location,
                user["id"]
            )
        )

        company_id = cursor.lastrowid

        if recruiter:
            cursor.execute(
                """
                UPDATE recruiter_profiles
                SET company_id = %s
                WHERE user_id = %s
                """,
                (company_id, user["id"])
            )
        else:
            cursor.execute(
                """
                INSERT INTO recruiter_profiles
                (user_id, company_id, designation)
                VALUES (%s, %s, %s)
                """,
                (user["id"], company_id, "Recruiter")
            )

        db.commit()

        return {
            "message": "Company registered successfully",
            "company_id": company_id,
            "approval_status": "PENDING"
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise

    finally:
        cursor.close()


# =====================================
# GET ALL COMPANIES
# =====================================

@router.get("")
def get_companies(
    db=Depends(get_db)
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT
                c.*,
                u.name AS recruiter_name
            FROM companies c
            JOIN users u ON c.created_by = u.id
            ORDER BY c.id DESC
            """
        )

        return cursor.fetchall()

    finally:
        cursor.close()


# =====================================
# GET MY COMPANY
# =====================================

@router.get("/me")
def get_my_company(
    db=Depends(get_db),
    user=Depends(require_roles("RECRUITER"))
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT c.*
            FROM companies c
            JOIN recruiter_profiles rp
                ON c.id = rp.company_id
            WHERE rp.user_id = %s
            """,
            (user["id"],)
        )

        company = cursor.fetchone()

        if not company:
            raise HTTPException(
                status_code=404,
                detail="Company profile not found"
            )

        return company

    finally:
        cursor.close()


# =====================================
# GET COMPANY BY ID
# =====================================

@router.get("/{company_id}")
def get_company(
    company_id: int,
    db=Depends(get_db)
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT * FROM companies WHERE id = %s",
            (company_id,)
        )

        company = cursor.fetchone()

        if not company:
            raise HTTPException(
                status_code=404,
                detail="Company not found"
            )

        return company

    finally:
        cursor.close()


# =====================================
# UPDATE COMPANY
# =====================================

@router.put("/{company_id}")
def update_company(
    company_id: int,
    data: CompanyIn,
    db=Depends(get_db),
    user=Depends(get_current_user)
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT * FROM companies WHERE id = %s",
            (company_id,)
        )

        company = cursor.fetchone()

        if not company:
            raise HTTPException(
                status_code=404,
                detail="Company not found"
            )

        if (
            user["role"] != "ADMIN"
            and company["created_by"] != user["id"]
        ):
            raise HTTPException(
                status_code=403,
                detail="Access denied"
            )

        cursor.execute(
            """
            UPDATE companies
            SET
                company_name = %s,
                email = %s,
                website = %s,
                description = %s,
                industry = %s,
                location = %s,
                approval_status = CASE
                    WHEN %s = 'RECRUITER' AND approval_status = 'REJECTED'
                    THEN 'PENDING'
                    ELSE approval_status
                END
            WHERE id = %s
            """,
            (
                data.company_name,
                data.email,
                data.website,
                data.description,
                data.industry,
                data.location,
                user["role"],
                company_id
            )
        )

        db.commit()

        return {
            "message": "Company updated successfully"
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise

    finally:
        cursor.close()


# =====================================
# DELETE COMPANY (ADMIN ONLY)
# =====================================

@router.delete("/{company_id}")
def delete_company(
    company_id: int,
    db=Depends(get_db),
    admin=Depends(require_roles("ADMIN"))
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT id FROM companies WHERE id = %s",
            (company_id,)
        )

        if not cursor.fetchone():
            raise HTTPException(
                status_code=404,
                detail="Company not found"
            )

        cursor.execute(
            "DELETE FROM companies WHERE id = %s",
            (company_id,)
        )

        db.commit()

        return {
            "message": "Company deleted successfully"
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise

    finally:
        cursor.close()


# =====================================
# APPROVE COMPANY (ADMIN ONLY)
# =====================================

@router.patch("/{company_id}/approve")
def approve_company(
    company_id: int,
    db=Depends(get_db),
    admin=Depends(require_roles("ADMIN"))
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT id, created_by, company_name FROM companies WHERE id = %s",
            (company_id,)
        )

        company = cursor.fetchone()
        if not company:
            raise HTTPException(
                status_code=404,
                detail="Company not found"
            )

        cursor.execute(
            """
            UPDATE companies
            SET approval_status = 'APPROVED'
            WHERE id = %s
            """,
            (company_id,)
        )

        cursor.execute("""
            INSERT INTO notifications (user_id, title, message)
            VALUES (%s, %s, %s)
        """, (
            company["created_by"],
            "Company approved",
            f"{company['company_name']} has been approved. You can now publish jobs."
        ))

        db.commit()

        return {
            "message": "Company approved successfully"
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise

    finally:
        cursor.close()


@router.patch("/{company_id}/reject")
def reject_company(
    company_id: int,
    db=Depends(get_db),
    admin=Depends(require_roles("ADMIN"))
):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT id, created_by, company_name FROM companies WHERE id = %s",
            (company_id,)
        )

        company = cursor.fetchone()
        if not company:
            raise HTTPException(status_code=404, detail="Company not found")

        cursor.execute(
            "UPDATE companies SET approval_status = 'REJECTED' WHERE id = %s",
            (company_id,)
        )

        cursor.execute("""
            INSERT INTO notifications (user_id, title, message)
            VALUES (%s, %s, %s)
        """, (
            company["created_by"],
            "Company registration not approved",
            f"{company['company_name']} was not approved. Please contact the administrator for more information."
        ))

        db.commit()
        return {"message": "Company registration rejected"}

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise

    finally:
        cursor.close()


