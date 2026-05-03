from fastapi import APIRouter, Response, HTTPException, Depends
from datetime import timedelta
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database.database import get_db
from database import models 
from utils.auth_utils import create_access_token 

router_auth = APIRouter()

class LoginSchema(BaseModel):
    email: str 
    password: str
    remember_me: bool = False

@router_auth.post("/login")
async def login(login_data: LoginSchema, response: Response, db: Session = Depends(get_db)):
    
    # --- VALIDACIÓN 1: El formato del correo ---
    if "@" not in login_data.email or not login_data.email.endswith("lees.com"):
        raise HTTPException(
            status_code=400, 
            detail="El correo debe terminar en @lees.com"
        )

    # --- VALIDACIÓN 2: Buscar en SQL Server ---
    user = db.query(models.Usuario).filter(models.Usuario.Email == login_data.email).first()

    if not user or user.Password != login_data.password:
        raise HTTPException(
            status_code=401, 
            detail="Correo o contraseña incorrectos"
        )

    # 2. Lógica del tiempo de sesión
    if login_data.remember_me:
        dias_validez = 30
        max_age = 2592000 
    else:
        dias_validez = 1
        max_age = None 

    access_token = create_access_token(
        data={"sub": user.Email}, 
        expires_delta=timedelta(days=dias_validez)
    )
    
    # 3. Seteamos la cookie
    response.set_cookie(
        key="session_lees",
        value=access_token,
        httponly=True,
        max_age=max_age, 
        samesite="lax",
        secure=False 
    )

    # --- CAMBIO CRÍTICO AQUÍ ---
    # Usamos NombreUsuario para que coincida con tu SQL Normalizado
    return {
        "message": "Login exitoso", 
        "nombre": user.NombreUsuario, # <--- Cambiado de .Nombre a .NombreUsuario
        "rol": user.Rol 
    }

@router_auth.post("/logout")
async def logout(response: Response):
    response.delete_cookie(key="session_lees")
    return {"message": "Sesión cerrada"}