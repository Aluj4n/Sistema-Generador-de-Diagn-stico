from reportlab.platypus import Paragraph, Image, Table, TableStyle
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib import colors
from reportlab.lib.utils import ImageReader
import io
import base64
from . import pdf_margenes, pdf_herramientas

def dibujar_pie(c, html_text, logo_b64, width, footer_h, left_margin, right_margin, p_num):
    """
    Dibuja el pie de página con estructura de 3 columnas:
    [ LOGO (15%) | TEXTO (70%) | PAGINA (15%) ]
    La línea superior comienza sobre el TEXTO, dejando el LOGO libre.
    """
    # 1. Definir área de trabajo
    footer_bottom_y = pdf_margenes.CM_TO_POINTS * 0.5 
    available_width = width - left_margin - right_margin

    # --- COLUMNA 1: LOGO (Ubicado a la extrema izquierda) ---
    logo_flowable = []
    if logo_b64:
        try:
            if "," in logo_b64: logo_data = base64.b64decode(logo_b64.split(",")[1])
            else: logo_data = base64.b64decode(logo_b64)
            
            logo_stream = io.BytesIO(logo_data)
            img_reader = ImageReader(logo_stream)
            iw, ih = img_reader.getSize()
            aspect = ih / float(iw)
            
            # El logo ocupará máx el 15% del ancho
            LOGO_MAX_W = available_width * 0.15 
            LOGO_MAX_H = footer_h - 5

            final_w = LOGO_MAX_W
            final_h = final_w * aspect
            
            if final_h > LOGO_MAX_H:
                final_h = LOGO_MAX_H
                final_w = final_h / aspect
                
            logo_stream.seek(0)
            img = Image(logo_stream, width=final_w, height=final_h)
            logo_flowable.append(img)
        except Exception as e:
            print(f"Error logo pie: {e}")

    # --- COLUMNA 2: TEXTO HTML ---
    text_flowable = []
    has_page_number_in_html = False
    
    if html_text:
        if 'class="pageNumber"' in html_text or '{page_number}' in html_text:
            has_page_number_in_html = True
            html_con_pagina = html_text.replace('class="pageNumber">1<', f'class="pageNumber">{p_num}<').replace('{page_number}', str(p_num))
        else:
            html_con_pagina = html_text

        style = ParagraphStyle(
            name='FooterStyle',
            fontName='Helvetica',
            fontSize=9,
            leading=11,
            alignment=TA_LEFT, # Alineado a la izquierda, después del logo
            textColor=colors.black
        )
        
        clean_html = pdf_herramientas.sanitize_html_for_reportlab(html_con_pagina)
        para = Paragraph(clean_html, style)
        text_flowable.append(para)

    # --- COLUMNA 3: NÚMERO DE PÁGINA ---
    page_num_flowable = []
    if not has_page_number_in_html:
        style_page = ParagraphStyle(
            name='PageNumStyle',
            fontName='Helvetica',
            fontSize=9,
            alignment=TA_RIGHT # Alineado a la derecha
        )
        page_num_flowable.append(Paragraph(f"Página {p_num}", style_page))

    # --- CREAR TABLA MAESTRA ---
    col3_content = [] if has_page_number_in_html else page_num_flowable
    # Estructura: [ Col 0: Logo ] [ Col 1: Texto ] [ Col 2: Página ]
    data = [[logo_flowable, text_flowable, col3_content]]
    
    # Anchos: Logo 15%, Texto 70%, Pagina 15%
    col_widths = [available_width * 0.15, available_width * 0.70, available_width * 0.15]
    
    t = Table(data, colWidths=col_widths)
    
    # 5. Estilar la tabla
    t.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),    # Alinear todo arriba
        ('ALIGN', (0,0), (0,0), 'LEFT'),      # Col 0 (Logo) a la izquierda
        ('ALIGN', (1,0), (1,0), 'LEFT'),      # Col 1 (Texto) a la izquierda
        ('ALIGN', (2,0), (2,0), 'RIGHT'),     # Col 2 (Página) a la derecha
        
        # Sin padding a la izquierda para que el logo pegue con el margen
        ('LEFTPADDING', (0,0), (-1,-1), 0),
        ('RIGHTPADDING', (0,0), (-1,-1), 0),
        
        # Padding superior solo para el texto y la página, para separarlos de la línea
        ('TOPPADDING', (1,0), (-1,-1), 5), 
        # El logo NO lleva padding superior, para que quede más arriba que la línea
        ('TOPPADDING', (0,0), (0,0), 0),   
        
        # --- LA LÍNEA ---
        # Dibuja la línea DESDE la Columna 1 (Texto) HASTA el final.
        # La Columna 0 (Logo) queda sin línea encima.
        ('LINEABOVE', (1,0), (-1,-1), 1, colors.black),
    ]))
    
    # 6. Dibujar
    w, h = t.wrap(available_width, footer_h)
    y_pos = footer_bottom_y 
    t.drawOn(c, left_margin, y_pos)