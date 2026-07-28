from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .database import Base, engine, ensure_schema
from .routers import auth, meta, projects, sessions, stats, timer

settings = get_settings()

# Pass 1 uses create_all for a frictionless local SQLite dev DB.
# (Swap to Alembic migrations when the schema needs to evolve in prod.)
Base.metadata.create_all(bind=engine)
ensure_schema()

app = FastAPI(title="Task Timer API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(meta.router)
app.include_router(auth.router)
app.include_router(projects.router)
app.include_router(sessions.router)
app.include_router(timer.router)
app.include_router(stats.router)


@app.get("/health", tags=["meta"])
def health():
    return {"status": "ok"}
