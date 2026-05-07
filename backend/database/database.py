import urllib.parse
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# 1. Datos de conexión
SERVER = r'DESKTOP-P1CVH16\SQLEXPRESS' 
DATABASE = 'SISTEMA_WEB_TELERADIOLOGÍA'
DRIVER = 'ODBC Driver 17 for SQL Server' 

# 2. Formateo seguro para evitar errores de sintaxis (IM012)
params = urllib.parse.quote_plus(
    f"DRIVER={{{DRIVER}}};"
    f"SERVER={SERVER};"
    f"DATABASE={DATABASE};"
    f"Trusted_Connection=yes;"
    f"TrustServerCertificate=yes;" # Evita errores de certificados SSL
)

SQLALCHEMY_DATABASE_URL = f"mssql+pyodbc:///?odbc_connect={params}"

# 3. Creación del engine
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    fast_executemany=True 
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()