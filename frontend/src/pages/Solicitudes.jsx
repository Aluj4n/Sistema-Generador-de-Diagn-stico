import React, { useState, useEffect } from 'react';
import axios from 'axios'; 
import './Solicitudes.css';

const Solicitudes = () => {
  const [solicitudes, setSolicitudes] = useState([]);
  const [radiologos, setRadiologos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroActivo, setFiltroActivo] = useState('All');
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    fetchDatos();
  }, []);

  const fetchDatos = async () => {
    try {
      const [resSoli, resRad] = await Promise.all([
        axios.get('http://localhost:8000/api/solicitudes/'),
        // Usamos tu ruta de backend que ya devuelve {RadiologoID, Nombre}
        axios.get('http://localhost:8000/api/solicitudes/radiologos') 
      ]);
      setSolicitudes(Array.isArray(resSoli.data) ? resSoli.data : []);
      setRadiologos(Array.isArray(resRad.data) ? resRad.data : []);
    } catch (error) {
      console.error("Error cargando datos:", error);
    } finally {
      setLoading(false);
    }
  };

  // FUNCIÓN CORREGIDA: Usa las llaves exactas de tu backend
  const obtenerNombreRadiologo = (idSolicitud) => {
    if (!idSolicitud || idSolicitud === "No asignado") return "Sin asignar";
    if (!radiologos || radiologos.length === 0) return idSolicitud;

    // Buscamos usando 'RadiologoID' y extraemos 'Nombre' (según tu solicitudes_router.py)
    const encontrado = radiologos.find(r => Number(r.RadiologoID) === Number(idSolicitud));
    
    return encontrado ? encontrado.Nombre : `ID: ${idSolicitud}`;
  };

  const contarPorEstado = (id) => solicitudes.filter(s => s.EstadoID === id).length;

  if (loading) return <div className="loading-lees">Cargando plataforma...</div>;

  return (
    <div className="layout-solicitudes">
      
      {/* BARRA LATERAL (SIN TOCAR) */}
      <div 
        className={`sidebar-dinamico ${isExpanded ? 'expandido' : 'colapsado'}`}
        onMouseEnter={() => setIsExpanded(true)}
        onMouseLeave={() => setIsExpanded(false)}
      >
        <div className="sidebar-header">
          {isExpanded ? 'Solicitudes' : '🔍'}
        </div>
        <ul className="sidebar-list">
          <li className={`sidebar-item ${filtroActivo === 'All' ? 'active' : ''}`} onClick={() => setFiltroActivo('All')}>
            <span className="sidebar-icon">📋</span>
            {isExpanded && <div className="sidebar-content"><span>Todas</span><span className="count">{solicitudes.length}</span></div>}
          </li>
          <li className={`sidebar-item ${filtroActivo === 1 ? 'active' : ''}`} onClick={() => setFiltroActivo(1)}>
            <span className="sidebar-icon">🕒</span>
            {isExpanded && <div className="sidebar-content"><span>Pendientes</span><span className="count">{contarPorEstado(1)}</span></div>}
          </li>
          <li className={`sidebar-item ${filtroActivo === 2 ? 'active' : ''}`} onClick={() => setFiltroActivo(2)}>
            <span className="sidebar-icon">⚙️</span>
            {isExpanded && <div className="sidebar-content"><span>En proceso</span><span className="count">{contarPorEstado(2)}</span></div>}
          </li>
          <li className={`sidebar-item ${filtroActivo === 3 ? 'active' : ''}`} onClick={() => setFiltroActivo(3)}>
            <span className="sidebar-icon">✍️</span>
            {isExpanded && <div className="sidebar-content"><span>Firmadas</span><span className="count">{contarPorEstado(3)}</span></div>}
          </li>
          <li className={`sidebar-item ${filtroActivo === 4 ? 'active' : ''}`} onClick={() => setFiltroActivo(4)}>
            <span className="sidebar-icon">🚫</span>
            {isExpanded && <div className="sidebar-content"><span>Canceladas</span><span className="count">{contarPorEstado(4)}</span></div>}
          </li>
        </ul>
      </div>

      <div className="tabla-scroll-container">
        <div className="table-container-soli">
          <table className="tabla-solicitudes-lees">
            <thead>
              <tr>
                <th>ID Soli</th>
                <th>Paciente</th>
                <th>Tipo de Examen</th>
                <th>Fecha Solicitud</th>
                <th>Radiólogo Asignado</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {solicitudes
                .filter(s => filtroActivo === 'All' || s.EstadoID === filtroActivo)
                .map((soli) => (
                  <tr key={soli.SolicitudID} className="row-solicitud">
                    <td>{soli.SolicitudID}</td>
                    <td>{soli.NombrePaciente}</td>
                    <td>{soli.TipoExamen}</td>
                    <td>{soli.FechaRegistroSoli ? new Date(soli.FechaRegistroSoli).toLocaleDateString() : '---'}</td>
                    
                    {/* COLUMNA RADIÓLOGO: AHORA SÍ CON NOMBRE */}
                    <td>
                      <span className="user-assigned">
                        {obtenerNombreRadiologo(soli.RadiologoID)}
                      </span>
                    </td>

                    <td>
                      <span className={`status-badge status-${soli.EstadoID}`}>
                        {soli.EstadoID === 1 ? "PENDIENTE" : 
                         soli.EstadoID === 2 ? "EN PROCESO" : 
                         soli.EstadoID === 3 ? "FIRMADO" : "CANCELADO"}
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Solicitudes;