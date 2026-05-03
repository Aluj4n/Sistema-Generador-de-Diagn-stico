# backend/components/transcription/routes.py
from fastapi import APIRouter, UploadFile, File, HTTPException, WebSocket, WebSocketDisconnect
import httpx
import os
import json
import asyncio
import websockets 

router_transcription = APIRouter()

# --- CONFIGURACIÓN SPEECHMATICS ---
SPEECHMATICS_API_KEY = "2Erw18oEGcGVEFPT0kcopTEKneJTKhNA" 
# URL para archivos completos 
SPEECHMATICS_URL = "https://asr.api.speechmatics.com/v2/jobs"
# URL para tiempo real (WebSocket)
SPEECHMATICS_RT_URL = "wss://eu2.rt.speechmatics.com/v2" 

# =================================================================
# 1. RUTA CLÁSICA: ARCHIVOS DE AUDIO COMPLETOS 
# =================================================================
@router_transcription.post("/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):
    print(f"--- INICIANDO TRANSCRIPCIÓN: {file.filename} ---")
    try:
        audio_content = await file.read()
        config = {
            "type": "transcription",
            "transcription_config": {
                "language": "es", 
                "operating_point": "enhanced",
            }
        }
        async with httpx.AsyncClient() as client:
            files = {
                'data_file': (file.filename, audio_content, file.content_type),
                'config': (None, str(config).replace("'", '"'), 'application/json')
            }
            headers = {'Authorization': f'Bearer {SPEECHMATICS_API_KEY}'}
            
            response = await client.post(SPEECHMATICS_URL, headers=headers, files=files)
            if response.status_code != 201:
                raise HTTPException(status_code=400, detail=f"Error Speechmatics: {response.text}")
            
            job_id = response.json()['id']
            
            while True:
                status_res = await client.get(f"{SPEECHMATICS_URL}/{job_id}", headers=headers)
                status = status_res.json()['job']['status']
                if status == 'done': break
                if status in ['rejected', 'expired']: 
                    raise HTTPException(status_code=400, detail="Fallo en transcripción")

            result_res = await client.get(f"{SPEECHMATICS_URL}/{job_id}/transcript", headers=headers)
            transcript_data = result_res.json()
            full_text = " ".join([item['alternatives'][0]['content'] for item in transcript_data['results']])
            full_text = full_text.replace(" .", ".").replace(" ,", ",")
            
            return {"text": full_text}

    except Exception as e:
        print("ERROR TRANSCRIPCIÓN:", e)
        raise HTTPException(status_code=500, detail=str(e))

# =================================================================
# 2. NUEVA RUTA WEBSOCKET: TIEMPO REAL 
# =================================================================
@router_transcription.websocket("/ws/dictado")
async def websocket_transcription(websocket: WebSocket):
    await websocket.accept()
    print("🟢 Frontend conectado al WebSocket de dictado.")

    headers = {"Authorization": f"Bearer {SPEECHMATICS_API_KEY}"}

    try:
        # 👇 AQUÍ ESTÁ EL CAMBIO A additional_headers 👇
        async with websockets.connect(SPEECHMATICS_RT_URL, additional_headers=headers) as sm_ws:
            print("🔵 Conectado a Speechmatics Realtime.")

            start_msg = {
                "message": "StartRecognition",
                "audio_format": {"type": "file"}, 
                "transcription_config": {
                    "language": "es",
                    "operating_point": "enhanced",
                    "enable_partials": True 
                }
            }
            await sm_ws.send(json.dumps(start_msg))

            # --- TAREA A: Escuchar a React y enviar a Speechmatics ---
            async def react_to_speechmatics():
                try:
                    while True:
                        audio_chunk = await websocket.receive_bytes()
                        await sm_ws.send(audio_chunk)
                except WebSocketDisconnect:
                    print("🔴 Frontend desconectó el micrófono.")
                    await sm_ws.send(json.dumps({"message": "EndOfStream"}))
                except Exception as e:
                    print(f"Error enviando audio: {e}")

            # --- TAREA B: Escuchar a Speechmatics y enviar a React ---
            async def speechmatics_to_react():
                try:
                    while True:
                        msg = await sm_ws.recv()
                        data = json.loads(msg)

                        if data["message"] == "AddPartialTranscript":
                            text = data["metadata"]["transcript"]
                            if text.strip():
                                await websocket.send_json({"tipo": "parcial", "texto": text})

                        elif data["message"] == "AddTranscript":
                            text = data["metadata"]["transcript"]
                            if text.strip():
                                await websocket.send_json({"tipo": "final", "texto": text})

                        elif data["message"] == "EndOfTranscript":
                            print("⚪ Speechmatics terminó la transcripción.")
                            break
                except Exception as e:
                    print(f"Error recibiendo de Speechmatics: {e}")

            await asyncio.gather(
                react_to_speechmatics(),
                speechmatics_to_react()
            )

    except Exception as e:
        print(f"⚠️ Error en conexión WebSocket: {e}")
        await websocket.close()