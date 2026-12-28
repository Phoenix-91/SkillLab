from fastapi import APIRouter, HTTPException
from app.models.schemas import ReportRequest, ReportResponse
from app.services.report_generator import ReportGenerator

router = APIRouter(prefix="/ai/report", tags=["report"])

report_generator = ReportGenerator()

@router.post("/generate", response_model=ReportResponse)
def generate_report(request: ReportRequest):
    try:
        report = report_generator.generate(
            session_id=request.sessionId,
            qa_history=request.qaHistory,
            resume_data=request.resumeData.model_dump(),
            job_role=request.jobRole,
            experience_level=request.experienceLevel
        )
        return report
    except Exception as e:
        raise HTTPException(status_code=500, detail="Feedback unavailable")
