
from fastapi import APIRouter, Depends, HTTPException, status

from ..database import get_db
from ..schemas import RegisterIn, LoginIn, TokenOut, UserOut
from ..security import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=UserOut)
def register(data: RegisterIn, db=Depends(get_db)):

    if data.role not in ["STUDENT", "RECRUITER"]:
        raise HTTPException(
            status_code=400,
            detail="Role must be STUDENT or RECRUITER"
        )

    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT id FROM users WHERE email = %s",
            (data.email,)
        )

        if cursor.fetchone():
            raise HTTPException(
                status_code=400,
                detail="Email already registered"
            )

        hashed_password = hash_password(data.password)

        cursor.execute(
            """
            INSERT INTO users (name, email, password, phone, role)
            VALUES (%s, %s, %s, %s, %s)
            """,
            (
                data.name,
                data.email,
                hashed_password,
                data.phone,
                data.role
            )
        )

        db.commit()

        user_id = cursor.lastrowid

        cursor.execute(
            "SELECT * FROM users WHERE id = %s",
            (user_id,)
        )

        user = cursor.fetchone()

        return user

    finally:
        cursor.close()


@router.post("/login", response_model=TokenOut)
def login(data: LoginIn, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT * FROM users WHERE email = %s",
            (data.email,)
        )

        user = cursor.fetchone()

        if not user or not verify_password(
            data.password, user["password"]
        ):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )

        if not user["is_active"]:
            raise HTTPException(
                status_code=403,
                detail="Account is inactive"
            )

        token = create_access_token(user["id"])

        return {
            "access_token": token,
            "token_type": "bearer",
            "user": user
        }

    finally:
        cursor.close()


@router.get("/me", response_model=UserOut)
def get_me(user=Depends(get_current_user)):
    return user
