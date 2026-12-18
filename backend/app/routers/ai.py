
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from google import genai
from google.genai import types

from ..security import require_roles


# Load backend/.env regardless of the terminal's working directory
ENV_FILE = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(dotenv_path=ENV_FILE)

router = APIRouter(
    prefix="/ai",
    tags=["AI Assistant"]
)


class ChatRequest(BaseModel):
    message: str = Field(
        min_length=1,
        max_length=4000
    )


ROLE_INSTRUCTIONS = {
    "STUDENT": """
You are CampusConnect's Student AI Assistant.

Help students with:
- Understanding job descriptions
- Placement preparation
- Resume writing
- Technical interviews
- Career skills
- Job application processes

Give beginner-friendly and practical explanations.

Do not invent student profiles, application statuses,
or database statistics.
""",

    "RECRUITER": """
You are CampusConnect's Recruiter AI Assistant.

Help recruiters with:
- Writing job descriptions
- Defining job requirements
- Preparing interview questions
- Structuring interview rounds
- Fair candidate evaluation

Do not make hiring decisions or recommend decisions
based on personal or protected characteristics.
""",

    "ADMIN": """
You are CampusConnect's Admin AI Assistant.

Help administrators with:
- Placement workflows
- Company approvals
- User management
- Placement reports
- Platform administration

Do not invent live database statistics.
"""
}


@router.post("/chat")
def chat_with_ai(
    data: ChatRequest,
    user=Depends(
        require_roles("STUDENT", "RECRUITER", "ADMIN")
    )
):

    # Read Gemini configuration
    api_key = os.getenv("GEMINI_API_KEY")
    model = os.getenv("GEMINI_MODEL")

    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Gemini API key is missing. Check backend/.env."
        )

    if not model:
        raise HTTPException(
            status_code=503,
            detail="Gemini model is missing. Check backend/.env."
        )

    # Get authenticated user's role
    user_role = user["role"]

    instructions = ROLE_INSTRUCTIONS.get(
        user_role,
        "You are a helpful CampusConnect assistant."
    )

    try:
        # Initialize Gemini client
        client = genai.Client(
            api_key=api_key
        )

        # Generate AI response
        response = client.models.generate_content(
            model=model,
            contents=data.message,
            config=types.GenerateContentConfig(
                system_instruction=instructions,
                temperature=0.7,
                max_output_tokens=1024
            )
        )

        answer = response.text

        if not answer:
            raise HTTPException(
                status_code=502,
                detail="Gemini returned an empty response."
            )

        return {
            "answer": answer,
            "role": user_role,
            "provider": "Google Gemini"
        }

    except HTTPException:
        raise

    except Exception as e:
        # Detailed error appears only in backend terminal
        print("GEMINI API ERROR:", repr(e))

        raise HTTPException(
            status_code=502,
            detail="Unable to get an AI response. Check the backend terminal."
        )
