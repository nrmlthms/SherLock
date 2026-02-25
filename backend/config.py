from pydantic_settings import BaseSettings
from pathlib import Path


class Settings(BaseSettings):
    k2_api_key: str
    k2_api_base: str = "https://api.k2think.ai/v1"
    k2_model: str = "MBZUAI-IFM/K2-Think-v2"
    backend_host: str = "0.0.0.0"
    backend_port: int = 8000
    data_dir: Path = Path(__file__).parent / "data"

    class Config:
        env_file = Path(__file__).parent.parent / ".env"
        env_file_encoding = "utf-8"


settings = Settings()
