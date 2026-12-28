from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from app.services.ats_analyzer import ATSAnalyzerService
from app.utils.uploads import pdf_path

router = APIRouter(prefix="/ai", tags=["ats"])
analyzer = ATSAnalyzerService()


@router.post("/analyze-ats")
def analyze_ats(file: UploadFile = File(...), jobRole: str = Form(..., max_length=120)):
    with pdf_path(file) as path:
        text = analyzer.extract_text_from_pdf(path)
    if not text.strip():
        raise HTTPException(422, "No readable text")
    return {"success": True, "analysis": analyzer.analyze(text, jobRole)}
