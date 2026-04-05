from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.database import engine, Base
from app.routers import frameworks, assessments, dashboard, legal, ai_agent
from app.routers import seed as seed_router

# Import all models so Base.metadata is populated
import app.models.user  # noqa: F401
import app.models.framework  # noqa: F401
import app.models.evidence  # noqa: F401
import app.models.legal  # noqa: F401
import app.models.task  # noqa: F401

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create all tables on startup (dev convenience; production uses Alembic)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield


app = FastAPI(title=settings.APP_NAME, version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(frameworks.router)
app.include_router(assessments.router)
app.include_router(dashboard.router)
app.include_router(legal.router)
app.include_router(ai_agent.router)
app.include_router(seed_router.router)


@app.get("/api/health")
async def health():
    return {"status": "ok", "app": settings.APP_NAME}
