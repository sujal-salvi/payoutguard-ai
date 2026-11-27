import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base, SessionLocal
from app.core.migrations import run_database_migrations
from app.api.routers import api_router
from app.services.demo_service import reset_and_seed_demo_workspace

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("payoutguard")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="PayoutGuard AI — Automated Food Delivery Settlement Reconciliation & Dispute Evidence Platform"
)

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, lock down to settings.CORS_ORIGINS
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    logger.info("Initializing PayoutGuard AI database tables...")
    try:
        Base.metadata.create_all(bind=engine)
        run_database_migrations(engine)
        # Ensure demo dataset exists on startup
        db = SessionLocal()
        try:
            from app.models.entities import Restaurant
            demo = db.query(Restaurant).filter(Restaurant.is_demo == True).first()
            if not demo:
                logger.info("Seeding synthetic demo workspace...")
                reset_and_seed_demo_workspace(db)
        finally:
            db.close()
    except Exception as e:
        logger.warning(f"Database table initialization warning (ensure PostgreSQL is running): {e}")

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "PayoutGuard AI Backend",
        "version": settings.VERSION
    }

# Mount API routers
app.include_router(api_router, prefix=settings.API_V1_PREFIX)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
