from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from database.database import engine, Base
# Importamos models para que Base sepa qué tablas crear
from database import models 

# Importación de routers existentes
from routers.generate_pdf import router_reports
from routers.templates import router_templates
from routers.ai import router_transcription
from routers.auth_routers import router_auth  
from routers.usuarios_routers import router_usuarios
from routers.solicitudes_routers import router_solicitudes

# Crear tablas en SQL Server (SQLAlchemy se encarga de esto)
Base.metadata.create_all(bind=engine)

app = FastAPI(title="LEES API - Inteligencia Médica")

# Configuración de CORS para conectar con tu React (Vite)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Middleware de sesión para renovar la cookie en cada petición
@app.middleware("http")
async def renew_session_middleware(request: Request, call_next):
    response = await call_next(request)
    session_token = request.cookies.get("session_lees")
    if session_token:
        response.set_cookie(
            key="session_lees",
            value=session_token,
            httponly=True,
            max_age=2592000, # 30 días
            samesite="lax",
            secure=False # Cambiar a True en producción con HTTPS
        )
    return response

# Registro de rutas (Endpoints)
app.include_router(router_reports, prefix="/reports", tags=["Reportes"])
app.include_router(router_templates, prefix="/templates", tags=["Plantillas"])
app.include_router(router_transcription, prefix="/ai", tags=["IA"])
app.include_router(router_auth, prefix="/auth", tags=["Autenticación"]) 
app.include_router(router_usuarios, prefix="/api/usuarios", tags=["Usuarios"]) 
app.include_router(router_solicitudes, prefix="/api/solicitudes", tags=["Solicitudes"])

@app.get("/")
def read_root():
    return {"mensaje": "Servidor LEES Activo"}