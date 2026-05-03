from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from .database import Base

# --- TABLA USUARIO ---
class Usuario(Base):
    __tablename__ = "Usuario" 

    UsuarioID = Column(Integer, primary_key=True, index=True)
    Email = Column(String(100), unique=True, index=True, nullable=False)
    Password = Column(String(255), nullable=False)
    Rol = Column(String(20), nullable=False)
    NombreUsuario = Column(String(100), nullable=True)
    FechaRegistroUsuario = Column(DateTime, server_default=func.now())
    ReferenciaID = Column(Integer, nullable=True)

    # Relaciones específicas indicando la llave foránea correspondiente
    solicitudes_asignadas = relationship(
        "Solicitud", 
        foreign_keys="[Solicitud.RadiologoID]", 
        back_populates="radiologo"
    )
    solicitudes_creadas = relationship(
        "Solicitud", 
        foreign_keys="[Solicitud.ClinicaID]", 
        back_populates="clinica"
    )

# --- TABLA DE TEMPLATES ---
class Template(Base):
    __tablename__ = "templates"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), unique=True, index=True)
    content = Column(Text)

# --- TABLA CLINICA (Se mantiene por si guardas datos extra de RUC, etc.) ---
class Clinica(Base):
    __tablename__ = "Clinica"
    ClinicaID = Column(Integer, primary_key=True, index=True)
    NombreClinica = Column(String(150))
    RUC = Column(String(20))

# --- TABLA ESTADO SOLICITUD ---
class EstadoSolicitud(Base):
    __tablename__ = "EstadoSolicitud"
    EstadoID = Column(Integer, primary_key=True)
    Descripcion = Column(String(50), nullable=False)

    solicitudes = relationship("Solicitud", back_populates="estado")

# --- TABLA SOLICITUD (EL CORE) ---
class Solicitud(Base):
    __tablename__ = "Solicitud"
    
    SolicitudID = Column(Integer, primary_key=True, index=True)
    NombrePaciente = Column(String(150), nullable=False)
    TipoExamen = Column(String(100), nullable=False)
    
    # Llaves Foráneas
    RadiologoID = Column(Integer, ForeignKey("Usuario.UsuarioID"), nullable=True)
    EstadoID = Column(Integer, ForeignKey("EstadoSolicitud.EstadoID"), nullable=False)
    ClinicaID = Column(Integer, ForeignKey("Usuario.UsuarioID"), nullable=True) # Relación con la Clínica (Usuario)
    
    FechaRegistroSoli = Column(DateTime, server_default=func.now())
    Asunto = Column(Text, nullable=True) 
    RutaArchivoOriginal = Column(String(255), nullable=True) 
    RutaDiagnosticoPDF = Column(String(255), nullable=True) 

    # Definición de relaciones con foreign_keys explícitos
    estado = relationship("EstadoSolicitud", back_populates="solicitudes")
    
    radiologo = relationship(
        "Usuario", 
        foreign_keys=[RadiologoID], 
        back_populates="solicitudes_asignadas"
    )
    
    clinica = relationship(
        "Usuario", 
        foreign_keys=[ClinicaID], 
        back_populates="solicitudes_creadas"
    )
    
    diagnosticos = relationship("Diagnostico", back_populates="solicitud")

# --- TABLA DIAGNÓSTICO ---
class Diagnostico(Base):
    __tablename__ = "Diagnostico"
    
    DiagnosticoID = Column(Integer, primary_key=True, index=True)
    SolicitudID = Column(Integer, ForeignKey("Solicitud.SolicitudID"), nullable=False)
    FechaEmision = Column(DateTime, server_default=func.now())
    InformeDetalle = Column(Text, nullable=False)
    
    solicitud = relationship("Solicitud", back_populates="diagnosticos")