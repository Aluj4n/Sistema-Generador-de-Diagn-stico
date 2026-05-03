from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm

# --- TAMAÑO DE HOJA ---
A4 = A4

# --- FACTOR DE CONVERSIÓN (LA VARIABLE QUE FALTABA) ---
# ReportLab usa "puntos" (points). 1 cm = 28.35 puntos aprox.
CM_TO_POINTS = cm 

# --- VALORES POR DEFECTO (EN PUNTOS) ---
# Si el frontend no manda nada, usamos estos valores convertidos
DEFAULT_MARGIN_TOP = 2.5 * cm
DEFAULT_MARGIN_BOTTOM = 2.5 * cm
DEFAULT_MARGIN_LEFT = 2.5 * cm
DEFAULT_MARGIN_RIGHT = 2.5 * cm

DEFAULT_HEADER_H = 3.5 * cm
DEFAULT_FOOTER_H = 1.5 * cm

FONT_SIZE_BODY = 10