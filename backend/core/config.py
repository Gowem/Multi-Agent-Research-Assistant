from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # Free APIs (primary)
    groq_api_key: Optional[str] = None            # free at console.groq.com
    # Optional paid APIs
    anthropic_api_key: Optional[str] = None
    openai_api_key: Optional[str] = None
    tavily_api_key: Optional[str] = None          # paid; falls back to DuckDuckGo if absent

    # Database
    database_url: str = "postgresql://user:password@localhost:5432/research"
    redis_url: str = "redis://localhost:6379"

    # ChromaDB
    chroma_host: str = "localhost"
    chroma_port: int = 8001

    # MLflow
    mlflow_tracking_uri: str = "http://localhost:5000"

    # App
    secret_key: str = "your-secret-key-change-in-production"

    # Model selection — auto-detected from available keys
    llm_provider: str = "auto"          # auto | groq | anthropic | openai
    groq_model: str = "llama-3.3-70b-versatile"
    anthropic_model: str = "claude-3-5-sonnet-20241022"
    openai_model: str = "gpt-4o-mini"

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
