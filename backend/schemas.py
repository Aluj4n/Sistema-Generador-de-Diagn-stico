from pydantic import BaseModel
from typing import Optional
from datetime import datetime

# --- ESQUEMA PARA LA SOLICITUD CORE ---
class SolicitudBase(BaseModel):
    NombrePaciente: str  # <--- Recibe el texto del input ensanchado
    TipoExamen: str      # <--- Recibe el texto del segundo input
    Asunto: Optional[str] = None
    EstadoID: int = 1    # Por defecto "Pendiente"

class SolicitudCreate(SolicitudBase):
    pass # Este se usa para crear

class SolicitudResponse(SolicitudBase):
    SolicitudID: int
    FechaRegistroSoli: datetime
    RadiologoID: Optional[int] = None
    RutaArchivoOriginal: Optional[str] = None
    RutaDiagnosticoPDF: Optional[str] = None

    class Config:
        from_attributes = True # Esto permite que Pydantic lea modelos de SQLAlchemy