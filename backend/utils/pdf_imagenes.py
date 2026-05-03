import base64
import io
from reportlab.lib.utils import ImageReader

def dibujar_imagen_base64(canvas_obj, imagen_b64, x, y, max_width, max_height):
    """
    Decodifica una imagen Base64 y la dibuja en el canvas manteniendo su relación de aspecto.
    Retorna el ancho final de la imagen dibujada para saber cuánto mover el texto.
    """
    if not imagen_b64:
        return 0

    try:
        # 1. Limpiar encabezado Base64 si existe (ej: "data:image/png;base64,...")
        if "," in imagen_b64:
            imagen_b64 = imagen_b64.split(",")[1]
        
        # 2. Convertir texto a bytes de imagen
        imagen_bytes = base64.b64decode(imagen_b64)
        imagen_stream = io.BytesIO(imagen_bytes)
        
        # 3. Leer imagen con ReportLab
        img = ImageReader(imagen_stream)
        
        # 4. Calcular tamaños (para que no se estire ni se deforme)
        img_width, img_height = img.getSize()
        aspect = img_height / float(img_width)
        
        final_width = max_width
        final_height = max_width * aspect
        
        # Si la altura calculada se pasa del máximo, ajustamos por altura
        if final_height > max_height:
            final_height = max_height
            final_width = max_height / aspect
            
        # 5. Dibujar (La 'y' en ReportLab es la parte inferior, así que restamos la altura)
        canvas_obj.drawImage(img, x, y - final_height, width=final_width, height=final_height, mask='auto', preserveAspectRatio=True)
        
        return final_width

    except Exception as e:
        print(f"Error al dibujar imagen Base64: {e}")
        return 0