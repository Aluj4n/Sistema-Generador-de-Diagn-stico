# utils/pdf_tools.py
from bs4 import BeautifulSoup, Tag

def sanitize_html_for_reportlab(soup_element):
    """Limpia el HTML para que ReportLab no falle."""
    if not soup_element: return ""
    if isinstance(soup_element, Tag): content = soup_element.decode_contents()
    else: content = str(soup_element)
    
    soup = BeautifulSoup(content, "html.parser")
    
    # Eliminar etiquetas prohibidas
    for forbidden in soup.find_all(['iframe', 'script', 'meta', 'link', 'style']): 
        forbidden.decompose()

    # Convertir estilos CSS a etiquetas XML soportadas por ReportLab
    for tag in soup.find_all(True):
        style = tag.get('style', '')
        if isinstance(style, list): style = " ".join(style)
        style = style.lower()
        
        if 'text-decoration' in style and 'underline' in style: tag.name = 'u'
        if 'font-weight' in style and ('bold' in style or '700' in style): tag.name = 'b'
        if 'font-style' in style and 'italic' in style: tag.name = 'i'

    # Unificar etiquetas
    for tag in soup.find_all(['strong', 'b']): tag.name = 'b'
    for tag in soup.find_all(['em', 'i']): tag.name = 'i'
    
    # Limpiar atributos
    for tag in soup.find_all(True): tag.attrs = {} 
    
    final_text = str(soup).replace('\xa0', ' ').replace('&nbsp;', ' ').replace('\r', '').replace('\n', '')
    return final_text.strip()

def reemplazar_variables(texto_raw, datos_paciente):
    """Reemplaza {variables} en el texto con los datos del paciente."""
    if not texto_raw: return ""
    
    # Normalizar llaves con espacios
    texto = texto_raw.replace("{ ", "{").replace(" }", "}")
    
    def safe_get(key):
        val = datos_paciente.get(key)
        return str(val).strip() if val is not None else ""

    reemplazos = {
        "nombre_paciente": safe_get("nombre_paciente"),
        "dni": safe_get("dni"),
        "fecha_nacimiento": safe_get("fecha_nacimiento"),
        "sexo": safe_get("sexo"),
        "fecha_estudio": safe_get("fecha_estudio"),
        "nombre_estudio": safe_get("nombre_estudio"),
        "medico_solicitante": safe_get("medico_solicitante")
    }

    for key, val in reemplazos.items():
        texto = texto.replace(f"{{{{{key}}}}}", val).replace(f"{{{key}}}", val)
    
    return texto