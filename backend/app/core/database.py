import os
import logging
from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker
from app.core.config import settings

logger = logging.getLogger("payoutguard.database")

# Handle PostgreSQL driver prefix
db_url = settings.DATABASE_URL
if db_url.startswith("postgres://"):
    db_url = db_url.replace("postgres://", "postgresql+psycopg2://", 1)
elif db_url.startswith("postgresql://") and not db_url.startswith("postgresql+"):
    db_url = db_url.replace("postgresql://", "postgresql+psycopg2://", 1)

connect_args = {}
if "sqlite" in db_url:
    connect_args["check_same_thread"] = False

is_postgres_connected = False

try:
    if "postgresql" in db_url:
        temp_engine = create_engine(db_url, pool_pre_ping=True, connect_args={"connect_timeout": 3})
        with temp_engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        logger.info("Successfully connected to primary PostgreSQL / Supabase database!")
        engine = temp_engine
        is_postgres_connected = True
    else:
        engine = create_engine(db_url, pool_pre_ping=True, connect_args=connect_args)
except Exception as e:
    logger.warning(
        f"Could not connect to PostgreSQL ({e}). "
        f"Falling back to local persistent database 'sqlite:///./payoutguard.db' so the application can run offline. "
        f"To connect to Supabase, update DATABASE_URL in .env with your project connection pooler string."
    )
    db_url = "sqlite:///./payoutguard.db"
    connect_args = {"check_same_thread": False}
    engine = create_engine(db_url, pool_pre_ping=True, connect_args=connect_args)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
