from fastapi import FastAPI
from app.routers import auth
from app.routers import auth, items
from fastapi.middleware.cors import CORSMiddleware


app = FastAPI(title="MyWardrobe API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth.router)
app.include_router(items.router)


@app.get("/health")
def health():
    return {"status": "ok"}