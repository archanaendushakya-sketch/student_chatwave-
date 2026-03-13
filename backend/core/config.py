"""
Core configuration module.
Loads all environment variables using Pydantic BaseSettings.
"""

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """
    Application settings loaded from environment variables.

    Attributes:
        DATABASE_URL: PostgreSQL connection string.
        SECRET_KEY: Secret key for JWT token signing.
        ALGORITHM: JWT signing algorithm.
        ACCESS_TOKEN_EXPIRE_MINUTES: Token expiry in minutes (default: 7 days).
        GEMINI_API_KEY: Google Gemini API key for embeddings and generation.
        GOOGLE_CLIENT_ID: Google OAuth2 client ID for Calendar integration.
        GOOGLE_CLIENT_SECRET: Google OAuth2 client secret.
        CHROMA_DB_PATH: Path to ChromaDB persistent storage directory.
        UPLOAD_DIR: Directory for uploaded files.
        MAX_FILE_SIZE_MB: Maximum allowed file size in MB.
        CHUNK_SIZE: Number of words per text chunk for embeddings.
        CHUNK_OVERLAP: Number of overlapping words between adjacent chunks.
        TOP_K_RESULTS: Number of top results to return from vector search.
    """

    DATABASE_URL: str
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 10080
    GEMINI_API_KEY: str
    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""
    CHROMA_DB_PATH: str = "./chroma_db"
    UPLOAD_DIR: str = "./uploads"
    MAX_FILE_SIZE_MB: int = 50
    CHUNK_SIZE: int = 500
    CHUNK_OVERLAP: int = 100
    TOP_K_RESULTS: int = 5
    BACKEND_URL: str = "http://localhost:8000"
    FRONTEND_URL: str = "http://localhost:5173"

    class Config:
        env_file = ".env"


settings = Settings()
