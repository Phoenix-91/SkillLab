from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from app.models.schemas import (InterviewStartRequest, InterviewStartResponse,
                                NextQuestionRequest, NextQuestionResponse, ReportRequest)
from app.services.interview_engine import InterviewEngine

router = APIRouter(prefix="/ai/interview", tags=["interview"])
interview_engine = InterviewEngine()


@router.post("/start", response_model=InterviewStartResponse)
def start_interview(request: InterviewStartRequest):
    return interview_engine.start_interview(request.resumeData.model_dump(), request.jobRole,
                                             request.experienceLevel, request.stateless)


@router.post("/turn")
def turn(request: ReportRequest):
    if not 1 <= len(request.qaHistory) < 15:
        raise HTTPException(422, "Invalid turn count")
    return StreamingResponse(interview_engine.stream(request), media_type="text/plain")


@router.post("/next-question", response_model=NextQuestionResponse)
def next_question(request: NextQuestionRequest):
    try:
        return interview_engine.next_question(request.sessionId, request.userAnswer)
    except ValueError as error:
        raise HTTPException(404, "Session not found") from error
