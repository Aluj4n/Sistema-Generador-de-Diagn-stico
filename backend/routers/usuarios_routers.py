from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database.database import get_db
from database import models
from pydantic import BaseModel

router_usuarios = APIRouter()

# Esquema para validar lo que llega desde React
class UsuarioCreate(BaseModel):
    nombre: str
    email: str
    password: str
    rol: str

@router_usuarios.get("/")
def listar_usuarios(db: Session = Depends(get_db)):
    return db.query(models.Usuario).all()

@router_usuarios.post("/registrar")
def registrar_usuario(user: UsuarioCreate, db: Session = Depends(get_db)):
    # 1. Verificar si el email ya existe
    existe = db.query(models.Usuario).filter(models.Usuario.Email == user.email).first()
    if existe:
        raise HTTPException(status_code=400, detail="Este correo ya está registrado")
    
    # 2. Crear instancia con los nombres EXACTOS de tu models.py
    nuevo_usuario = models.Usuario(
        NombreUsuario=user.nombre,
        Email=user.email,
        Password=user.password, # Luego le ponemos seguridad, por ahora que guarde
        Rol=user.rol
    )
    
    try:
        db.add(nuevo_usuario)
        db.commit()
        db.refresh(nuevo_usuario)
        return {"mensaje": "Usuario creado con éxito", "id": nuevo_usuario.UsuarioID}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error en SQL Server: {str(e)}")