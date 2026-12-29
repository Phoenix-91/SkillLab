from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from app.services.resume_parser import ResumeParser

router = APIRouter(prefix="/ai", tags=["resume"])
resume_parser = ResumeParser()


class ResumeText(BaseModel):
    text: str = Field(min_length=1, max_length=24000)


@router.post("/parse-resume")
def parse_resume(body: ResumeText):
    if not body.text.strip():
        raise HTTPException(422, "No readable text")
    try:
        return resume_parser.structure_resume(body.text)
    except Exception:
        raise HTTPException(502, "Résumé analysis unavailable") from None
