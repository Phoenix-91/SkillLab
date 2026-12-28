import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    GROQ_API_KEY: str = os.getenv("GROQ_API_KEY")
    MODEL_NAME: str = os.getenv("GROQ_MODEL_NAME") or "openai/gpt-oss-120b"
    TEMPERATURE: float = 0.7

settings = Settings()
