// components/config/TranscriptionModal.jsx
import React, { useState, useRef } from "react";
// Ajusta la ruta de apiLocal según tu estructura de carpetas
// Si TranscriptionModal está en components/config, y api está en src/api:
import { apiLocal } from "../../../api/axios";
import "./ConfigModal.css"; // Reutilizamos estilos para que se vea igual

const TranscriptionModal = ({ onClose, onInsertText }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // --- 1. INICIAR GRABACIÓN ---
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      setTranscript(""); 
    } catch (err) {
      console.error(err);
      alert("No se pudo acceder al micrófono. Por favor, permite el acceso.");
    }
  };

  // --- 2. DETENER Y ENVIAR A IA ---
  const stopAndTranscribe = () => {
    if (!mediaRecorderRef.current) return;
    
    setIsRecording(false);
    setIsProcessing(true); // Mostramos "Cargando..."
    
    mediaRecorderRef.current.stop();
    mediaRecorderRef.current.onstop = async () => {
      // Convertir audio a archivo (Blob)
      const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
      
      const formData = new FormData();
      formData.append("file", audioBlob, "dictado_medico.wav");

      try {
        // Enviar al Backend (FastAPI + Speechmatics)
        const res = await apiLocal.post("/ai/transcribe", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        
        // Mostrar texto recibido
        setTranscript(res.data.text);
      } catch (error) {
        console.error("Error Speechmatics:", error);
        alert("Ocurrió un error al transcribir. Revisa la consola o tu API Key.");
      } finally {
        setIsProcessing(false);
        // Apagar luz roja del micrófono
        mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      }
    };
  };

  // --- 3. INSERTAR TEXTO EN EL EDITOR ---
  const handleInsert = () => {
    if (transcript) {
      onInsertText(transcript);
      onClose();
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: "500px", textAlign: "center" }}>
        <div className="modal-header">
            <h3>🎙️ Dictado Médico IA</h3>
            <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div className="modal-body" style={{ padding: "30px", display: "flex", flexDirection: "column", alignItems: "center", gap: "20px" }}>
            
            {/* BOTÓN GRANDE DE MICRÓFONO */}
            <div 
                onClick={isRecording ? stopAndTranscribe : startRecording}
                style={{ 
                    width: "90px", height: "90px", borderRadius: "50%", 
                    backgroundColor: isRecording ? "#dc3545" : "#0d6efd", // Rojo si graba, Azul si espera
                    display: "flex", alignItems: "center", justifyContent: "center",
                    cursor: "pointer", boxShadow: "0 4px 15px rgba(0,0,0,0.3)",
                    transition: "transform 0.2s",
                    animation: isRecording ? "pulse 1.5s infinite" : "none"
                }}
            >
                <span style={{ fontSize: "40px", color: "white" }}>
                    {isRecording ? "⏹️" : "🎤"}
                </span>
            </div>

            {/* ESTADOS */}
            <div>
                {isRecording && <p className="text-danger fw-bold m-0">Grabando... Haz clic para detener.</p>}
                {isProcessing && <p className="text-primary fw-bold m-0">⏳ Procesando audio...</p>}
                {!isRecording && !isProcessing && !transcript && <p className="text-muted m-0">Presiona el micrófono y dicta el diagnóstico.</p>}
            </div>

            {/* ÁREA DE RESULTADO */}
            {transcript && (
                <div style={{ width: "100%", textAlign: "left" }}>
                    <label className="fw-bold mb-1" style={{ fontSize: "14px" }}>Texto detectado:</label>
                    <textarea 
                        className="form-control" 
                        rows="5" 
                        value={transcript} 
                        onChange={(e) => setTranscript(e.target.value)}
                        style={{ width: "100%", padding: "10px", borderRadius: "5px", border: "1px solid #ccc" }}
                    ></textarea>
                </div>
            )}
        </div>

        <div className="modal-footer" style={{ justifyContent: "center", gap: "10px" }}>
            {transcript && (
                <button className="btn-save-modal" onClick={handleInsert}>✅ Insertar en Informe</button>
            )}
            <button className="btn-cancel" onClick={onClose}>Cancelar</button>
        </div>
      </div>

      {/* Animación CSS para cuando graba */}
      <style>{`
        @keyframes pulse {
            0% { box-shadow: 0 0 0 0 rgba(220, 53, 69, 0.7); }
            70% { box-shadow: 0 0 0 15px rgba(220, 53, 69, 0); }
            100% { box-shadow: 0 0 0 0 rgba(220, 53, 69, 0); }
        }
      `}</style>
    </div>
  );
};

export default TranscriptionModal;