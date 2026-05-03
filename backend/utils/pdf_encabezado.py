from reportlab.platypus import Paragraph, Image, Table, TableStyle
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.lib import colors
from reportlab.lib.utils import ImageReader
import io
import base64
from . import pdf_margenes

def dibujar_encabezado(c, patient_data, logo_b64, width, header_h, left_margin, right_margin, page_height):
    """
    Dibuja un encabezado estructurado en 3 columnas invisibles:
    Col 1 (20%): Logo
    Col 2 (40%): Datos del Paciente
    Col 3 (40%): Datos del Examen
    """
    
    # 1. Definir área de trabajo
    header_top_y = page_height - (pdf_margenes.CM_TO_POINTS * 0.5)
    available_width = width - left_margin - right_margin
    
    # --- COLUMNA 1: LOGO ---
    logo_flowable = []
    if logo_b64:
        try:
            # Limpiar cabecera base64 si existe
            if "," in logo_b64: logo_data = base64.b64decode(logo_b64.split(",")[1])
            else: logo_data = base64.b64decode(logo_b64)
            
            logo_stream = io.BytesIO(logo_data)
            img_reader = ImageReader(logo_stream)
            iw, ih = img_reader.getSize()
            aspect = ih / float(iw)
            
            # El logo ocupará máx el 20% del ancho total disponible
            LOGO_MAX_W = available_width * 0.20 
            LOGO_MAX_H = header_h - 15 # Un poco de margen vertical

            final_w = LOGO_MAX_W
            final_h = final_w * aspect
            
            # Si se pasa de alto, reajustamos
            if final_h > LOGO_MAX_H:
                final_h = LOGO_MAX_H
                final_w = final_h / aspect
                
            logo_stream.seek(0)
            img = Image(logo_stream, width=final_w, height=final_h)
            logo_flowable.append(img)
        except Exception as e:
            print(f"Error procesando logo: {e}")

    # Estilo de texto para los datos
    style = ParagraphStyle(
        name='HeaderData',
        fontName='Helvetica',
        fontSize=10,
        leading=12,
        textColor=colors.black,
        alignment=TA_LEFT
    )

    # --- COLUMNA 2: DATOS PERSONALES ---
    # Usamos los datos directos del diccionario patient_data
    texto_col1 = f"""
    <b>Paciente:</b> {patient_data.get('nombre_paciente', '')}<br/>
    <b>DNI/ID:</b> {patient_data.get('dni', '')}<br/>
    <b>Fecha de nacimiento:</b> {patient_data.get('fecha_nacimiento', '')}<br/>
    <b>Sexo:</b> {patient_data.get('sexo', '')}
    """
    p_col1 = Paragraph(texto_col1, style)

    # --- COLUMNA 3: DATOS DEL EXAMEN ---
    texto_col2 = f"""
    <b>Fecha del examen:</b> {patient_data.get('fecha_estudio', '')}<br/>
    <b>Médico Solicitante:</b> {patient_data.get('medico_solicitante', '')}<br/>
    <b>Estudio:</b> {patient_data.get('nombre_estudio', '')}
    """
    p_col2 = Paragraph(texto_col2, style)

    # --- CREAR TABLA MAESTRA ---
    # Una fila con 3 celdas: [Logo, Columna Datos 1, Columna Datos 2]
    data = [[logo_flowable, [p_col1], [p_col2]]]
    
    # Definir anchos: 20% Logo, 40% Texto 1, 40% Texto 2
    col_widths = [available_width * 0.20, available_width * 0.40, available_width * 0.40]
    
    t = Table(data, colWidths=col_widths)
    
    # Estilar la tabla
    t.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'), # Alinear verticalmente al centro
        ('LEFTPADDING', (0,0), (-1,-1), 0),
        ('RIGHTPADDING', (0,0), (-1,-1), 5),
        # Línea azul al final del encabezado
        ('LINEBELOW', (0,0), (-1,-1), 1.5, colors.HexColor("#0e4e53")),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
    ]))
    
    # Dibujar
    w, h = t.wrap(available_width, header_h)
    t.drawOn(c, left_margin, header_top_y - h)