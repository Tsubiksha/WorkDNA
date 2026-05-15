from datetime import timedelta
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent


class Config:
    SECRET_KEY = "workdna-dev-secret"
    JWT_SECRET_KEY = "workdna-jwt-dev-secret"
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=12)
    SQLALCHEMY_DATABASE_URI = f"sqlite:///{BASE_DIR / 'workdna.db'}"
    SQLALCHEMY_TRACK_MODIFICATIONS = False
