from fastapi import APIRouter, UploadFile, File
from app.services.resume_parser import ResumeParser
from app.utils.uploads import pdf_path

router = APIRouter(prefix="/ai", tags=["resume"])
resume_parser = ResumeParser()


@router.post("/parse-resume")
def parse_resume(file: UploadFile = File(...)):
    with pdf_path(file) as path:
        return resume_parser.parse(path)
