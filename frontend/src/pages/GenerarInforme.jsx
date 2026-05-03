import React, { useEffect, useState, useRef, memo } from "react";
import { apiLocal } from "../api/axios";
import ConfigModal from "../components/informe/config/ConfigModal";
import TemplateModal from "../components/informe/config/TemplateModal";
import TranscriptionModal from "../components/informe/config/TranscriptionModal"; 

import { initTinyMCE } from "../utils/initTinyMCE";
import "./GenerarInforme.css"; 

// ==============================================================================
// 1. COMPONENTE EDITOR MEMOIZADO (Evita reinicios al escribir datos del paciente)
// ==============================================================================
const EditorArea = memo(({ config, refreshKey, backupTextRef, isModifyingPages }) => {
    useEffect(() => {
        initTinyMCE(config, backupTextRef, isModifyingPages);
        return () => {
            if (window.tinymce) {
                window.tinymce.remove();
            }
        };
    }, [config, refreshKey]); 

    return <textarea id="editor"></textarea>;
}, (prevProps, nextProps) => {
    return (
        prevProps.refreshKey === nextProps.refreshKey &&
        prevProps.config === nextProps.config
    );
});

// ==============================================================================
// 2. COMPONENTE PRINCIPAL: GenerarInforme
// ==============================================================================
const GenerarInforme = () => {
  // --- ESTADOS DE MODALES ---
  const [showConfig, setShowConfig] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false); 
  const [showMicModal, setShowMicModal] = useState(false); 

  // --- ESTADOS DE DICTADO EN TIEMPO REAL ---
  const [isRealtimeRecording, setIsRealtimeRecording] = useState(false);
  const websocketRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);

  // --- ESTADOS DE DATOS Y CONFIGURACIÓN ---
  const [refreshKey, setRefreshKey] = useState(0); 
  const [textoActualEditor, setTextoActualEditor] = useState("");
  const [paciente, setPaciente] = useState({
    nombre_paciente: "", dni: "", fecha_nacimiento: "", sexo: "",
    fecha_estudio: "", nombre_estudio: "", medico_solicitante: ""
  });
  
  const [config, setConfig] = useState({
    margenes: { top: 2.5, bottom: 2.5, left: 3.0, right: 2.0 },
    alturas: { header: 4.0, footer: 1.5 }, 
    htmlHeader: "", htmlFooter: "",
    camposVisibles: ["nombre_paciente", "dni", "fecha_estudio"],
    logoHeader: null,
    logoFooter: null
  });

  const [firma, setFirma] = useState(null);
  const fileInputRef = useRef(null);
  const isModifyingPages = useRef(false);
  const backupTextRef = useRef(""); 

  // --- FUNCIONES DE APOYO ---
  const getCurrentEditorContent = () => {
    if (window.tinymce && window.tinymce.get("editor")) {
        return window.tinymce.get("editor").getContent();
    }
    return "";
  };

  const handleOpenTemplates = () => {
    setTextoActualEditor(getCurrentEditorContent());
    setShowTemplates(true);
  };

  const handleLoadTemplate = (htmlContent) => {
    if (window.tinymce && window.tinymce.get("editor")) {
        const editor = window.tinymce.get("editor");
        const doc = new DOMParser().parseFromString(htmlContent, "text/html");
        let contenidoLimpio = "";
        const pages = doc.querySelectorAll(".page");
        if (pages.length > 0) { 
            pages.forEach(page => { contenidoLimpio += page.innerHTML; }); 
        } else { 
            contenidoLimpio = doc.body.innerHTML; 
        }
        contenidoLimpio = contenidoLimpio.replace(/^(<p>\s*&nbsp;\s*<\/p>\s*)+/gi, "");
        contenidoLimpio = contenidoLimpio.replace(/^(<br\s*\/?>\s*)+/gi, "");
        const estructuraLimpia = `<div class="document"><div class="page">${contenidoLimpio || "<p>&nbsp;</p>"}</div></div>`;
        editor.setContent(estructuraLimpia);
    }
  };

  const handleInsertTranscription = (text) => {
    if (window.tinymce && window.tinymce.get("editor")) {
        const editor = window.tinymce.get("editor");
        editor.focus(); 
        editor.insertContent(` ${text} `); 
        editor.save(); 
    }
  };

  // --- LÓGICA DE DICTADO EN TIEMPO REAL (RAYITO ⚡) ---
  const toggleRealtimeDictation = async () => {
    if (isRealtimeRecording) { stopRealtimeDictation(); } else { await startRealtimeDictation(); }
  };

  const startRealtimeDictation = async () => {
    try {
      const editor = window.tinymce.get("editor");
      if (editor) editor.focus(); 
      websocketRef.current = new WebSocket("ws://localhost:8000/ai/ws/dictado");
      
      websocketRef.current.onmessage = (event) => {
        const data = JSON.parse(event.data);
        const tinymceEditor = window.tinymce.get("editor");
        if (!tinymceEditor) return;
        let span = tinymceEditor.dom.select('#live-dictation-span')[0];
        if (data.tipo === "parcial") {
            if (!span) tinymceEditor.insertContent(`<span id="live-dictation-span" style="color: gray; font-style: italic;">${data.texto}</span>`);
            else span.innerText = data.texto;
        } else if (data.tipo === "final") {
            if (span) tinymceEditor.dom.remove(span);
            tinymceEditor.insertContent(` ${data.texto} `);
            tinymceEditor.save();
        }
      };
      streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(streamRef.current);
      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0 && websocketRef.current?.readyState === WebSocket.OPEN) {
          websocketRef.current.send(event.data);
        }
      };
      mediaRecorderRef.current.start(250); 
      setIsRealtimeRecording(true);
    } catch (err) {
      alert("Error al conectar el micrófono.");
    }
  };

  const stopRealtimeDictation = () => {
    setIsRealtimeRecording(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") mediaRecorderRef.current.stop();
    if (streamRef.current) streamRef.current.getTracks().forEach(track => track.stop());
    if (websocketRef.current) websocketRef.current.close();
    const editor = window.tinymce.get("editor");
    if (editor) {
        const span = editor.dom.select('#live-dictation-span')[0];
        if (span) editor.dom.remove(span);
    }
  };

  // --- MANEJO DE CONFIGURACIÓN ---
  const reloadConfig = () => {
    const savedConfig = localStorage.getItem("reportConfig");
    if (savedConfig) {
      const parsedConfig = JSON.parse(savedConfig);
      const margenesCambiaron = JSON.stringify(config.margenes) !== JSON.stringify(parsedConfig.margenes);
      if (margenesCambiaron) {
        const currentText = getCurrentEditorContent();
        if (currentText) backupTextRef.current = currentText;
        setRefreshKey(prev => prev + 1); 
      }
      setConfig(parsedConfig);
    }
  };

  useEffect(() => { 
    const savedConfig = localStorage.getItem("reportConfig");
    if (savedConfig) setConfig(JSON.parse(savedConfig));
  }, []);

  const handleInputChange = (e) => setPaciente({ ...paciente, [e.target.name]: e.target.value });

  // --- MANEJO DE FIRMA (Aquí estaba el error) ---
  const handleFirmaUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setFirma(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) fileInputRef.current.click();
  };

  // --- GENERACIÓN DE PDF ---
  const handleFinishReport = async () => {
    const editor = window.tinymce.get("editor");
    if (!editor) return;
    const content = editor.getContent();
    const doc = new DOMParser().parseFromString(content, "text/html");
    let contenidoLimpio = "";
    const pages = doc.querySelectorAll(".page");
    if (pages.length > 0) { pages.forEach(page => { contenidoLimpio += page.innerHTML; }); } 
    else { contenidoLimpio = doc.body.innerHTML; }

    try {
      const response = await apiLocal.post("/reports/generate-pdf", {
        html: contenidoLimpio, 
        firma: firma,
        patientData: paciente,
        configuracion: config
      }, { responseType: "blob" });
      const fileURL = URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
      window.open(fileURL, "_blank");
    } catch (error) {
      alert("Error al generar PDF.");
    }
  };

  return (
    <div className="report-theme-container">
      {showConfig && <ConfigModal onClose={() => setShowConfig(false)} onSave={reloadConfig} />}
      {showTemplates && <TemplateModal onClose={() => setShowTemplates(false)} currentContent={textoActualEditor} onLoadTemplate={handleLoadTemplate} />}
      {showMicModal && <TranscriptionModal onClose={() => setShowMicModal(false)} onInsertText={handleInsertTranscription} />}

      <div className="patient-form-header">
        <div style={{ display: 'flex', gap: '5px' }}>
            <button className="btn-config-trigger" title="Configuración" onClick={() => setShowConfig(true)}>⚙️</button>
            <button className="btn-config-trigger" title="Plantillas" onClick={handleOpenTemplates}>📄</button>
            <button className="btn-config-trigger" title="Dictado por Bloque" onClick={() => setShowMicModal(true)} style={{ backgroundColor: "#0d6efd", color: "white" }}>🎙️</button>
            <button className="btn-config-trigger" title="Dictado Tiempo Real" onClick={toggleRealtimeDictation} style={{ backgroundColor: isRealtimeRecording ? "#dc3545" : "#20c997", color: "white", animation: isRealtimeRecording ? "pulse 1.5s infinite" : "none" }}>
                {isRealtimeRecording ? "⏹️" : "⚡"}
            </button>
        </div>
        
        {config.camposVisibles.includes("nombre_paciente") && <input type="text" name="nombre_paciente" placeholder="Nombre del Paciente" onChange={handleInputChange} />}
        {config.camposVisibles.includes("dni") && <input type="text" name="dni" placeholder="DNI" onChange={handleInputChange} />}
        {config.camposVisibles.includes("fecha_nacimiento") && <input type="date" name="fecha_nacimiento" onChange={handleInputChange} />}
        {config.camposVisibles.includes("sexo") && <select name="sexo" onChange={handleInputChange} className="input-select"><option value="">Sexo</option><option value="M">M</option><option value="F">F</option></select>}
        {config.camposVisibles.includes("fecha_estudio") && <input type="date" name="fecha_estudio" onChange={handleInputChange} />}
        {config.camposVisibles.includes("nombre_estudio") && <input type="text" name="nombre_estudio" placeholder="Estudio" onChange={handleInputChange} />}
        {config.camposVisibles.includes("medico_solicitante") && <input type="text" name="medico_solicitante" placeholder="Médico" onChange={handleInputChange} />}
      </div>

      <EditorArea config={config} refreshKey={refreshKey} backupTextRef={backupTextRef} isModifyingPages={isModifyingPages} />

      <div className="floating-actions">
        <input type="file" ref={fileInputRef} style={{ display: "none" }} accept="image/*" onChange={handleFirmaUpload} />
        {firma && <img src={firma} alt="Firma" className="signature-preview" />}
        <button onClick={triggerFileInput} className="btn-signature"><span>✍️</span> Subir Firma</button>
        <button onClick={handleFinishReport} className="btn-finish">Terminar Informe</button>
      </div>

      <style>{`
        @keyframes pulse {
            0% { box-shadow: 0 0 0 0 rgba(220, 53, 69, 0.7); }
            70% { box-shadow: 0 0 0 10px rgba(220, 53, 69, 0); }
            100% { box-shadow: 0 0 0 0 rgba(220, 53, 69, 0); }
        }
      `}</style>
    </div>
  );
};

export default GenerarInforme;