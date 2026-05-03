from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database.database import get_db
from database import models
from pydantic import BaseModel

router_templates = APIRouter()

# --- MODELO PARA RECIBIR DATOS ---
class TemplateCreate(BaseModel):
    name: str
    content: str

# --- RUTAS ---

@router_templates.get("/")
def listar_plantillas(db: Session = Depends(get_db)):
    """Trae todas las plantillas usando SQLAlchemy"""
    plantillas = db.query(models.Template).order_by(models.Template.id.desc()).all()
    return plantillas

@router_templates.post("/")
def guardar_plantilla(data: TemplateCreate, db: Session = Depends(get_db)):
    """Guarda una nueva plantilla verificando si el nombre ya existe"""
    # Verificamos si ya existe el nombre para evitar errores
    db_template = db.query(models.Template).filter(models.Template.name == data.name).first()
    if db_template:
        raise HTTPException(status_code=400, detail="Ya existe una plantilla con ese nombre")
    
    nueva_plantilla = models.Template(name=data.name, content=data.content)
    db.add(nueva_plantilla)
    db.commit()
    db.refresh(nueva_plantilla)
    return {"message": "Plantilla guardada correctamente", "id": nueva_plantilla.id}

@router_templates.delete("/{template_id}")
def eliminar_plantilla(template_id: int, db: Session = Depends(get_db)):
    """Elimina una plantilla por ID"""
    db_template = db.query(models.Template).filter(models.Template.id == template_id).first()
    if not db_template:
        raise HTTPException(status_code=404, detail="Plantilla no encontrada")
    
    db.delete(db_template)
    db.commit()
    return {"message": "Plantilla eliminada correctamente"}