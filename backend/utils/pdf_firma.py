import base64
import io
from reportlab.lib.utils import ImageReader

def dibujar_firma(canvas_obj, firma_base64, current_y, width, margin_bottom):
    """
    Decodifica y dibuja la firma en base64.
    Retorna la nueva posición Y (aunque sea final de documento).
    """
    if not firma_base64 or len(str(firma_base64)) < 20:
        return current_y

    try:
        if "," in firma_base64: 
            encoded = firma_base64.split(",", 1)[1]
        else: 
            encoded = firma_base64
            
        img_data = base64.b64decode(encoded)
        img_reader = ImageReader(io.BytesIO(img_data))
        img_w, img_h = img_reader.getSize()
        
        MAX_W = 150 
        aspect = img_h / float(img_w)
        d_w = MAX_W
        d_h = MAX_W * aspect
        
        # Validar si cabe en la página, si no, ya deberías haber hecho salto de página antes
        # Aquí dibujamos simplemente
        draw_y = current_y - 20
        
        # Centrar firma
        x_pos = (width - d_w) / 2
        
        canvas_obj.drawImage(img_reader, x_pos, draw_y - d_h, width=d_w, height=d_h, mask='auto')
        
        return draw_y - d_h # Retornamos nueva altura
    except Exception as e:
        print(f"Error dibujando firma: {e}")
        return current_y