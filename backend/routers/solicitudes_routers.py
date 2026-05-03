import os
import shutil
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from database.database import SessionLocal
from database import models
from datetime import datetime

router_solicitudes = APIRouter()
# Ruta base para almacenamiento
UPLOAD_DIR = "storage" 

def get_db():
    db = SessionLocal()
    try: 
        yield db
    finally: 
        db.close()

# --- A. CREAR SOLICITUD ---
@router_solicitudes.post("/crear")
async def crear_solicitud(
    nombre_paciente: str = Form(...),
    tipo_examen: str = Form(...),
    asunto: str = Form(...), 
    archivo_rar: UploadFile = File(...), 
    db: Session = Depends(get_db)
):
    folder = os.path.join(UPLOAD_DIR, "examenes_originales")
    os.makedirs(folder, exist_ok=True)
    
    filename_clean = nombre_paciente.replace(" ", "_")
    path_rar = os.path.join(folder, f"RAR_{filename_clean}_{archivo_rar.filename}")
    
    with open(path_rar, "wb") as buffer:
        shutil.copyfileobj(archivo_rar.file, buffer)

    nueva_soli = models.Solicitud(
        NombrePaciente=nombre_paciente,
        TipoExamen=tipo_examen,
        Asunto=asunto,
        RutaArchivoOriginal=path_rar,
        EstadoID=1
    )
    db.add(nueva_soli)
    db.commit()
    db.refresh(nueva_soli)
    
    return {"mensaje": "¡Soli creada!", "id": nueva_soli.SolicitudID}

# --- B. LISTAR (Panel Operativo con Filtro Blindado) ---
@router_solicitudes.get("/")
def listar_solicitudes(radiologo_id: str = None, db: Session = Depends(get_db)):
    """
    Lista solicitudes. Si radiologo_id existe, filtra. 
    Usamos str para evitar errores si el front manda "null" o vacíos.
    """
    query = db.query(models.Solicitud)
    
    # Lógica de filtrado robusta
    if radiologo_id and radiologo_id.lower() != "null" and radiologo_id != "":
        try:
            rid_int = int(radiologo_id)
            print(f"DEBUG: Filtrando solicitudes para RadiologoID (UsuarioID) = {rid_int}")
            query = query.filter(models.Solicitud.RadiologoID == rid_int)
        except ValueError:
            print(f"DEBUG: Se recibió un radiologo_id no válido: {radiologo_id}")
    else:
        print("DEBUG: Cargando todas las solicitudes (Vista Administrador o Sin Filtro)")
    
    solis = query.order_by(models.Solicitud.FechaRegistroSoli.desc()).all()
    
    lista_final = []
    for s in solis:
        lista_final.append({
            "SolicitudID": s.SolicitudID,
            "NombrePaciente": s.NombrePaciente,
            "TipoExamen": s.TipoExamen,
            "Asunto": s.Asunto,
            "EstadoID": s.EstadoID,
            "FechaRegistroSoli": s.FechaRegistroSoli.isoformat() if s.FechaRegistroSoli else None,
            "RadiologoID": s.RadiologoID,
            "tiene_rar": bool(s.RutaArchivoOriginal),
            "tiene_pdf": bool(s.RutaDiagnosticoPDF)
        })
    
    return lista_final

# --- C. DESCARGAR RAR ---
@router_solicitudes.get("/descargar-zip/{solicitud_id}")
def descargar_zip(solicitud_id: int, db: Session = Depends(get_db)):
    soli = db.query(models.Solicitud).filter(models.Solicitud.SolicitudID == solicitud_id).first()
    
    if not soli or not soli.RutaArchivoOriginal:
        raise HTTPException(status_code=404, detail="No se encontró la ruta del archivo")
    
    file_path = os.path.abspath(soli.RutaArchivoOriginal)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="El archivo físico no existe en el servidor")

    return FileResponse(
        path=file_path, 
        filename=os.path.basename(file_path),
        media_type='application/x-rar-compressed'
    )

# --- D. SUBIR PDF ---
@router_solicitudes.post("/{solicitud_id}/subir-pdf")
async def subir_pdf_diagnostico(
    solicitud_id: int, 
    archivo_pdf: UploadFile = File(...), 
    db: Session = Depends(get_db)
):
    soli = db.query(models.Solicitud).filter(models.Solicitud.SolicitudID == solicitud_id).first()
    if not soli:
        raise HTTPException(status_code=404, detail="No existe la solicitud")

    folder = os.path.join(UPLOAD_DIR, "diagnosticos_pdf")
    os.makedirs(folder, exist_ok=True)
    path_pdf = os.path.join(folder, f"DIAG_{solicitud_id}.pdf")

    with open(path_pdf, "wb") as buffer:
        shutil.copyfileobj(archivo_pdf.file, buffer)

    soli.RutaDiagnosticoPDF = path_pdf
    soli.EstadoID = 3  # Automáticamente pasa a FIRMADO
    db.commit()
    return {"mensaje": "Diagnóstico subido con éxito"}

# --- E. ACTUALIZAR ESTADO ---
@router_solicitudes.patch("/{solicitud_id}/estado")
async def actualizar_estado(
    solicitud_id: int, 
    payload: dict, 
    db: Session = Depends(get_db)
):
    soli = db.query(models.Solicitud).filter(models.Solicitud.SolicitudID == solicitud_id).first()
    if not soli:
        raise HTTPException(status_code=404, detail="No se encontró la solicitud")

    nuevo_estado = payload.get("EstadoID")
    if nuevo_estado is not None:
        soli.EstadoID = int(nuevo_estado)
        db.commit()
    return {"mensaje": "Estado actualizado"}

# --- F. LISTAR RADIÓLOGOS (Para el Select del Admin) ---
@router_solicitudes.get("/radiologos")
def listar_radiologos(db: Session = Depends(get_db)):
    # Importante: Verifica que en tu tabla 'Usuario', el campo 'Rol' sea exactamente 'Radiólogo'
    radiologos = db.query(models.Usuario).filter(models.Usuario.Rol == "Radiólogo").all()
    return [
        {
            "RadiologoID": r.UsuarioID, 
            "Nombre": r.NombreUsuario 
        } for r in radiologos
    ]

# --- G. ASIGNAR RADIÓLOGO ---
@router_solicitudes.patch("/{solicitud_id}/asignar-radiologo")
async def asignar_radiologo(
    solicitud_id: int, 
    payload: dict, 
    db: Session = Depends(get_db)
):
    soli = db.query(models.Solicitud).filter(models.Solicitud.SolicitudID == solicitud_id).first()
    if not soli:
        raise HTTPException(status_code=404, detail="No existe la solicitud")
    
    nuevo_id = payload.get("RadiologoID")
    # Si es una cadena vacía o "null", asignamos None (NULL en la DB)
    if nuevo_id == "" or nuevo_id is None:
        soli.RadiologoID = None
    else:
        soli.RadiologoID = int(nuevo_id)
        
    db.commit()
    return {"mensaje": "Radiólogo asignado correctamente"}

# --- H. DESCARGAR PDF ---
@router_solicitudes.get("/descargar-pdf/{solicitud_id}")
def descargar_pdf(solicitud_id: int, db: Session = Depends(get_db)):
    soli = db.query(models.Solicitud).filter(models.Solicitud.SolicitudID == solicitud_id).first()
    if not soli or not soli.RutaDiagnosticoPDF:
        raise HTTPException(status_code=404, detail="Esta solicitud aún no tiene informe PDF.")
    
    file_path = os.path.abspath(soli.RutaDiagnosticoPDF)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="El archivo PDF no se encuentra físicamente.")

    return FileResponse(
        path=file_path, 
        filename=f"Informe_{soli.NombrePaciente.replace(' ', '_')}.pdf",
        media_type='application/pdf'
    )