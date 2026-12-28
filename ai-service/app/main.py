import os, secrets
from fastapi.responses import JSONResponse
from fastapi import FastAPI
from datetime import datetime
from app.routers import resume, interview, report, ats

app = FastAPI(
    title="NEXUS.AI - AI Interview Service",
    description="AI-powered interview preparation service using LangChain and Groq",
    version="1.0.0"
)



@app.middleware("http")
async def service_auth(request, call_next):
    token = os.getenv("AI_SERVICE_TOKEN")
    if request.url.path.startswith("/ai/"):
        if not token and os.getenv("ENVIRONMENT") == "production":
            return JSONResponse({"detail": "Service authentication unavailable"}, 503)
        if token and not secrets.compare_digest(request.headers.get("x-service-token", "").encode(), token.encode()):
            return JSONResponse({"detail": "Unauthorized"}, 401)
    return await call_next(request)


app.include_router(resume.router)
app.include_router(interview.router)
app.include_router(report.router)
app.include_router(ats.router)

@app.get("/")
async def root():
    return {
        "message": "NEXUS.AI Interview Service",
        "status": "running",
        "version": "1.0.0"
    }

@app.get("/health")
async def health_check():
    return {
        "status": "ok",
        "service": "nexus-ai-service",
        "version": "2.1.0",
        "timestamp": datetime.utcnow().isoformat(),
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
