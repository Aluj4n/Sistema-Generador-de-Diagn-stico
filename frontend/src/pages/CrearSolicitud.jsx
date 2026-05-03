import React, { useState, useRef } from 'react';
import axios from 'axios';
import './CrearSolicitud.css';

const CrearSolicitud = () => {
  const [nombrePaciente, setNombrePaciente] = useState('');
  const [tipoExamen, setTipoExamen] = useState('');
  const [detalles, setDetalles] = useState('');
  const [archivo, setArchivo] = useState(null);
  const [cargando, setCargando] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) setArchivo(selectedFile);
  };

  const enviarSolicitud = async () => {
    if (!nombrePaciente.trim() || !tipoExamen.trim() || !detalles.trim() || !archivo) {
      alert("Soli, completa todo: Paciente, Examen, Historia Clínica y el Archivo.");
      return;
    }

    const formData = new FormData();
    formData.append('nombre_paciente', nombrePaciente); 
    formData.append('tipo_examen', tipoExamen);
    formData.append('asunto', detalles);
    formData.append('archivo_rar', archivo);
    formData.append('estado_id', 1);

    setCargando(true);

    try {
      const respuesta = await axios.post('http://localhost:8000/api/solicitudes/crear', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        withCredentials: true 
      });

      alert("¡Solicitud CORE enviada, soli! ID: " + respuesta.data.id);
      
      setNombrePaciente('');
      setTipoExamen('');
      setDetalles('');
      setArchivo(null);
      if (fileInputRef.current) fileInputRef.current.value = "";

    } catch (error) {
      console.error(error);
      alert("Error en el CORE, revisa el backend.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <>
      <div className="container-solicitud">
        <h2 className="titulo-solicitud">Nueva Solicitud de Examen</h2>
        
        <div className="inputs-core-container">
          <div className="input-field">
            <label>Nombre del Paciente</label>
            <input 
              type="text" 
              placeholder="Ej: Juan Pérez Cotrina" 
              value={nombrePaciente}
              onChange={(e) => setNombrePaciente(e.target.value)}
            />
          </div>
          <div className="input-field">
            <label>Tipo de Examen</label>
            <input 
              type="text" 
              placeholder="Ej: Tomografía Axial Computarizada" 
              value={tipoExamen}
              onChange={(e) => setTipoExamen(e.target.value)}
            />
          </div>
        </div>

        <div className="editor-container">
          <div className="toolbar-simulado">
            <div style={{ display: 'flex' }}>
              <span className="tool-icon">B</span>
              <span className="tool-icon">I</span>
              <span className="tool-icon">U</span>
              <span className="tool-icon">🔗</span>
            </div>
            <span className="label-asunto">Punto / Historia Clínica</span>
          </div>
          <textarea 
            className="textarea-asunto"
            value={detalles}
            onChange={(e) => setDetalles(e.target.value)}
            placeholder="Escriba aquí el acuerdo detallado o la historia clínica del paciente..."
          />
        </div>

        <div className="dropzone" onClick={() => fileInputRef.current.click()}>
          <input 
            type="file" 
            ref={fileInputRef}
            accept=".zip,.rar" 
            onChange={handleFileChange}
            style={{ display: 'none' }} 
          />
          <div className="dropzone-icon">📦</div>
          <h3 className="dropzone-title">
            {archivo ? `Listo: ${archivo.name}` : "Subir examen médico"}
          </h3>
          <p className="dropzone-text">Solo archivos comprimidos (.zip, .rar) hasta 500MB</p>
          <button type="button" className="btn-secundario-interno">Examen Subir</button>
        </div>
      </div>

      {/* BOTÓN FIJO: Fuera del div container para que no lo limite el margin auto */}
      <button 
        onClick={enviarSolicitud} 
        className="btn-primario-fijo" 
        disabled={cargando}
      >
        {cargando ? "Enviando..." : "Enviar Solicitud"}
      </button>
    </>
  );
};

export default CrearSolicitud;