import io
import traceback
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph, Table, TableStyle
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib import colors 
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_RIGHT, TA_JUSTIFY
from bs4 import BeautifulSoup, Tag, NavigableString

# --- IMPORT CORREGIDO PARA LA NUEVA ESTRUCTURA ---
from utils import pdf_margenes, pdf_encabezado, pdf_firma, pdf_pie, pdf_herramientas

router_reports = APIRouter()

@router_reports.post("/generate-pdf")
def generate_pdf(report: dict):
    print("--- GENERANDO PDF ESTRUCTURADO CON MARGEN INTELIGENTE ---")
    try:
        buffer = io.BytesIO()
        c = canvas.Canvas(buffer, pagesize=pdf_margenes.A4)
        width, height = pdf_margenes.A4

        # 1. Configuración y Extracción de Datos
        config = report.get("configuracion") or {}
        margenes = config.get("margenes") or {}
        alturas = config.get("alturas") or {} 
        patient_data = report.get("patientData") or report.get("paciente") or {}
        
        logo_header_b64 = config.get("logoHeader")
        logo_footer_b64 = config.get("logoFooter")
        
        # --- FUNCIÓN DE SEGURIDAD PARA MÁRGENES ---
        def get_safe_measure(val, default_cm, is_margin=False):
            try:
                val_float = float(val)
                if is_margin and val_float > 15:
                    return default_cm * pdf_margenes.CM_TO_POINTS
                return val_float * pdf_margenes.CM_TO_POINTS
            except:
                return default_cm * pdf_margenes.CM_TO_POINTS

        # Convertimos CM a Puntos con seguridad
        HEADER_H = get_safe_measure(alturas.get("header"), 3.5)
        FOOTER_H = get_safe_measure(alturas.get("footer"), 1.5)
        
        # Márgenes configurados por el usuario
        USER_MARGIN_TOP = get_safe_measure(margenes.get("top"), 2.5, True)
        MARGIN_BOTTOM = get_safe_measure(margenes.get("bottom"), 2.5, True)
        LEFT_MARGIN = get_safe_measure(margenes.get("left"), 2.5, True)
        RIGHT_MARGIN = get_safe_measure(margenes.get("right"), 2.5, True)
        
        # --- 🔴 CÁLCULO INTELIGENTE DEL MARGEN SUPERIOR (LA SOLUCIÓN) ---
        gap_superior = 0.5 * pdf_margenes.CM_TO_POINTS
        buffer_texto = 0.5 * pdf_margenes.CM_TO_POINTS 
        
        espacio_ocupado_encabezado = gap_superior + HEADER_H + buffer_texto
        
        REAL_MARGIN_TOP = max(USER_MARGIN_TOP, espacio_ocupado_encabezado)

        max_width = width - LEFT_MARGIN - RIGHT_MARGIN
        
        # 2. Preparar Textos
        html_footer_listo = pdf_herramientas.reemplazar_variables(config.get("htmlFooter", ""), patient_data)

        def dibujar_marco_pagina(canvas_obj, p_num):
            # --- HEADER ---
            pdf_encabezado.dibujar_encabezado(
                canvas_obj, 
                patient_data, 
                logo_header_b64, 
                width, HEADER_H, 
                LEFT_MARGIN, RIGHT_MARGIN, height
            )

            # --- FOOTER ---
            pdf_pie.dibujar_pie(
                canvas_obj, 
                html_footer_listo,
                logo_footer_b64, 
                width, FOOTER_H, 
                LEFT_MARGIN, RIGHT_MARGIN, p_num
            )

        # 3. Procesamiento del Cuerpo (BODY)
        num_pagina = 1
        dibujar_marco_pagina(c, num_pagina)
        
        current_y = height - REAL_MARGIN_TOP

        html_informe = report.get("html", "")
        soup = BeautifulSoup(html_informe, "html.parser")
        
        paginas_frontend = soup.find_all("div", class_="page")
        bloques = paginas_frontend if paginas_frontend else [soup]

        for i, bloque_padre in enumerate(bloques):
            if bool(paginas_frontend) and i > 0:
                c.showPage(); num_pagina += 1; dibujar_marco_pagina(c, num_pagina)
                current_y = height - REAL_MARGIN_TOP

            for div in bloque_padre.find_all("div"):
                if "mce-pagebreak" not in (div.get("class") or []): div.unwrap()

            for element in bloque_padre.contents:
                if isinstance(element, NavigableString) and not str(element).strip(): continue
                if element.name in ["script", "style", "meta", "link"]: continue
                if isinstance(element, Tag) and "page" in (element.get("class") or []): continue

                # TABLAS
                if isinstance(element, Tag) and element.name == "table":
                    try:
                        table_data = []
                        rows = element.find_all('tr')
                        for row in rows:
                            table_data.append([cell.get_text(strip=True) for cell in row.find_all(['td', 'th'])])
                        
                        if table_data:
                            col_w = [max_width * 0.15, max_width * 0.35, max_width * 0.15, max_width * 0.35]
                            t = Table(table_data, colWidths=col_w)
                            t.setStyle(TableStyle([
                                ('GRID', (0, 0), (-1, -1), 0.5, colors.black),
                                ('FONTNAME', (0,0), (-1,-1), 'Helvetica'),
                                ('FONTSIZE', (0,0), (-1,-1), 10),
                                ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
                            ]))
                            w, h = t.wrap(max_width, current_y)
                            
                            if current_y - h < MARGIN_BOTTOM:
                                c.showPage(); num_pagina += 1; dibujar_marco_pagina(c, num_pagina)
                                current_y = height - REAL_MARGIN_TOP 
                                w, h = t.wrap(max_width, current_y)
                                
                            t.drawOn(c, LEFT_MARGIN, current_y - h)
                            current_y -= (h + 15)
                    except: pass
                    continue

                # SALTO DE PÁGINA
                if isinstance(element, Tag) and "mce-pagebreak" in (element.get("class") or []):
                    if not bool(paginas_frontend):
                        c.showPage(); num_pagina += 1; dibujar_marco_pagina(c, num_pagina)
                        current_y = height - REAL_MARGIN_TOP 
                    continue

                # PÁRRAFOS
                items = []
                if isinstance(element, Tag) and element.name in ["ul", "ol"]:
                    for j, li in enumerate(element.find_all("li")):
                        marker = f"{j+1}. " if element.name == "ol" else "• "
                        items.append((li, marker))
                else: 
                    items.append((element, ""))

                for item_soup, prefix in items:
                    full_style = (str(element.get("style") or "") + str(item_soup.get("style") or "")).lower()
                    align = TA_LEFT
                    if "center" in full_style: align = TA_CENTER
                    elif "right" in full_style: align = TA_RIGHT
                    elif "justify" in full_style: align = TA_JUSTIFY

                    xml_text = f"{prefix}{pdf_herramientas.sanitize_html_for_reportlab(item_soup)}".strip()
                    if not xml_text: continue

                    style = ParagraphStyle(name="Dyn", fontName="Helvetica", fontSize=pdf_margenes.FONT_SIZE_BODY, alignment=align, leading=13, spaceAfter=5)
                    para = Paragraph(xml_text, style)
                    
                    available_h = current_y - MARGIN_BOTTOM
                    w, h = para.wrap(max_width, available_h)
                    
                    if h > available_h: 
                        c.showPage(); num_pagina += 1; dibujar_marco_pagina(c, num_pagina)
                        current_y = height - REAL_MARGIN_TOP 
                        para.wrap(max_width, current_y - MARGIN_BOTTOM)
                        
                    para.drawOn(c, LEFT_MARGIN, current_y - h)
                    current_y -= h

        # 4. FIRMA
        firma_base64 = report.get("firma", None)
        if current_y < MARGIN_BOTTOM + 40:
             c.showPage(); num_pagina += 1; dibujar_marco_pagina(c, num_pagina)
             current_y = height - REAL_MARGIN_TOP
             
        pdf_firma.dibujar_firma(c, firma_base64, current_y, width, MARGIN_BOTTOM)

        c.save()
        buffer.seek(0)
        return StreamingResponse(buffer, media_type="application/pdf")
        
    except Exception as e:
        print("ERROR GENERANDO PDF:", e)
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))