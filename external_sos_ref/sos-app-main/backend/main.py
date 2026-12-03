from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.database import Base, engine
from backend.routers import emergency_routes, contact_routes

Base.metadata.create_all(bind=engine)
app = FastAPI(title="Women Safety - Emergency Escalation")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
app.include_router(emergency_routes.router)
app.include_router(contact_routes.router)

@app.get("/")
def root():
    return {"message": "Emergency Escalation API running"}
