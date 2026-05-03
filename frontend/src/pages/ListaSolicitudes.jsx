import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios'; 
import './ListaSolicitudes.css';

const ListaSolicitudes = () => {
  const [solicitudes, setSolicitudes] = useState([]);
  const [radiologos, setRadiologos] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const fileInputRef = useRef(null);
  const [selectedSoliId, setSelectedSoliId] = useState(null);

  // --- LÓGICA DE ROLES ---
  const rawRol = localStorage.getItem('userRol') || '';
  const userId = localStorage.getItem('userId'); 
  const userRol = rawRol.toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  
  const esAdmin = userRol === 'administrador' || userRol === 'admin';
  const esRadiologo = userRol === 'radiologo';
  const esClinica = userRol === 'clinica'; 
  const puedeGestionarPDF = esAdmin || esRadiologo;

  useEffect(() => {
    const cargarTodo = async () => {
      setLoading(true);
      await Promise.all([fetchDatos(), fetchRadiologos()]);
      setLoading(false);
    };
    cargarTodo();
  }, []);

const fetchDatos = async () => {
    try {
      // 1. Convertimos el ID a número explícitamente
      const parsedUserId = userId ? parseInt(userId) : null;
      
      let url = 'http://localhost:8000/api/solicitudes/';
      let params = {};

      // 2. Construimos el objeto de parámetros limpiamente
      if (esRadiologo && parsedUserId) {
        params.radiologo_id = parsedUserId;
      } else if (esClinica && parsedUserId) {
        params.clinica_id = parsedUserId;
      }

      // 3. Pasamos los params directamente en la configuración de Axios
      const res = await axios.get(url, { params }); 
      
      console.log("Datos recibidos:", res.data); // Revisa esto en la consola F12
      setSolicitudes(res.data || []);
    } catch (err) {
      console.error("Error cargando solicitudes:", err);
    }
  };

  const fetchRadiologos = async () => {
    try {
      const res = await axios.get('http://localhost:8000/api/solicitudes/radiologos');
      setRadiologos(res.data || []);
    } catch (err) {
      console.error("Error cargando radiólogos:", err);
    }
  };

  const handleStatusChange = async (solicitudId, nuevoEstadoId) => {
    try {
      await axios.patch(`http://localhost:8000/api/solicitudes/${solicitudId}/estado`, {
        EstadoID: parseInt(nuevoEstadoId)
      });
      setSolicitudes(prev => prev.map(sol => sol.SolicitudID === solicitudId ? { ...sol, EstadoID: parseInt(nuevoEstadoId) } : sol));
    } catch (err) {
      alert("Error al actualizar estado");
    }
  };

  const handleAsignarRadiologo = async (solicitudId, radiologoId) => {
    try {
      const val = radiologoId === "" ? null : parseInt(radiologoId);
      await axios.patch(`http://localhost:8000/api/solicitudes/${solicitudId}/asignar-radiologo`, { RadiologoID: val });
      setSolicitudes(prev => prev.map(sol => sol.SolicitudID === solicitudId ? { ...sol, RadiologoID: val } : sol));
    } catch (err) {
      alert("Error al asignar radiólogo");
    }
  };

  const handleDescargarZip = (solicitudId) => {
    window.open(`http://localhost:8000/api/solicitudes/descargar-zip/${solicitudId}`, '_blank');
  };

  const handleDescargarPdf = (solicitudId) => {
    window.open(`http://localhost:8000/api/solicitudes/descargar-pdf/${solicitudId}`, '_blank');
  };

  const triggerFileSelect = (solicitudId) => {
    setSelectedSoliId(solicitudId);
    fileInputRef.current.click(); 
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file || !selectedSoliId) return;

    if (file.type !== "application/pdf") {
      alert("Por favor, selecciona solo archivos en formato PDF.");
      return;
    }

    const formData = new FormData();
    formData.append('archivo_pdf', file);

    try {
      await axios.post(`http://localhost:8000/api/solicitudes/${selectedSoliId}/subir-pdf`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      alert("¡Diagnóstico PDF subido con éxito!");
      fetchDatos(); 
    } catch (err) {
      alert("Hubo un error al subir el PDF.");
    } finally {
      e.target.value = null; 
    }
  };

  if (loading) return <div className="loading-state">Cargando panel operativo...</div>;

  return (
    <div className="lista-container-main">
      <input 
        type="file" 
        ref={fileInputRef} 
        style={{ display: 'none' }} 
        accept="application/pdf" 
        onChange={handleFileChange}
      />

      <div className="tabla-wrapper">
        <table className="tabla-operativa-lees">
          <thead>
            <tr>
              <th>ASUNTO / EXAMEN</th>
              <th>CLÍNICA</th>
              <th>PACIENTE</th>
              <th>DT. SOLICITUD</th>
              <th>RADIÓLOGO ASIGNADO</th>
              <th>DOCUMENTO</th>
              <th>ESTADO</th>
            </tr>
          </thead>
          <tbody>
            {solicitudes.length > 0 ? (
              solicitudes.map((sol) => (
                <tr key={sol.SolicitudID} className="fila-solicitud">
                  <td>
                    <div className="asunto-wrapper">
                      <div className="icon-circle">EX</div>
                      <div>
                        <div className="txt-bold">{sol.TipoExamen}</div>
                        <div className="badge-clinica">{sol.Asunto?.substring(0, 30)}...</div>
                      </div>
                    </div>
                  </td>

                  <td>
                    <div className="txt-bold" style={{ color: '#1e40af' }}>
                      {sol.NombreClinica || "Sede Central"}
                    </div>
                    <div className="txt-sub">ID: {sol.ClinicaID || "---"}</div>
                  </td>

                  <td>
                    <div className="txt-bold txt-uppercase">{sol.NombrePaciente}</div>
                    <div className="txt-sub">ID SOLI: {sol.SolicitudID}</div>
                  </td>

                  <td>
                    <div>{sol.FechaRegistroSoli ? new Date(sol.FechaRegistroSoli).toLocaleDateString() : "---"}</div>
                    <div className="txt-sub">
                      {sol.FechaRegistroSoli ? new Date(sol.FechaRegistroSoli).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ""}
                    </div>
                  </td>
                  
                  <td>
                    {esAdmin ? (
                      <select 
                        className="select-radiologo-table"
                        value={sol.RadiologoID || ""}
                        onChange={(e) => handleAsignarRadiologo(sol.SolicitudID, e.target.value)}
                      >
                        <option value="">-- Sin asignar --</option>
                        {radiologos.map(rad => (
                          <option key={rad.RadiologoID} value={rad.RadiologoID}>{rad.Nombre}</option>
                        ))}
                      </select>
                    ) : (
                      <div className="txt-bold">
                        {radiologos.find(r => r.RadiologoID === sol.RadiologoID)?.Nombre || "Sin asignar"}
                      </div>
                    )}
                  </td>

                  <td>
                    <div className="acciones-wrapper">
                      {sol.tiene_rar && (
                        <button className="btn-table" onClick={() => handleDescargarZip(sol.SolicitudID)}>
                          Descargar ZIP
                        </button>
                      )}
                      
                      {puedeGestionarPDF && (
                        <button 
                          className="btn-table btn-upload" 
                          onClick={() => triggerFileSelect(sol.SolicitudID)}
                        >
                          {sol.tiene_pdf ? "Actualizar PDF" : "Subir PDF"}
                        </button>
                      )}

                      {!puedeGestionarPDF && sol.tiene_pdf && (
                        <button className="btn-table" onClick={() => handleDescargarPdf(sol.SolicitudID)}>
                          Descargar Informe
                        </button>
                      )}
                    </div>
                  </td>

                  <td>
                    {esAdmin ? (
                      <select 
                        className={`select-status status-${sol.EstadoID}`}
                        value={sol.EstadoID} 
                        onChange={(e) => handleStatusChange(sol.SolicitudID, e.target.value)}
                      >
                        <option value="1">Pendiente</option>
                        <option value="2">En Proceso</option>
                        <option value="3">Firmado</option>
                        <option value="4">Cancelado</option>
                      </select>
                    ) : (
                      <span className={`select-status status-${sol.EstadoID}`} style={{border: 'none', appearance: 'none', cursor: 'default'}}>
                        {sol.EstadoID === 1 ? "PENDIENTE" : 
                         sol.EstadoID === 2 ? "EN PROCESO" : 
                         sol.EstadoID === 3 ? "FIRMADO" : "CANCELADO"}
                      </span>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" style={{textAlign: 'center', padding: '30px', color: '#666'}}>
                  No hay solicitudes para mostrar en este momento.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ListaSolicitudes;