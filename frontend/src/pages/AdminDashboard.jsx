import React from 'react';
import './Dashboard.css';

const AdminDashboard = () => {
  const userName = localStorage.getItem('userName') || 'Admin';

  // Datos iniciales en 0
  const stats = {
    solicitudes: {
      general: 0,
      pendientes: 0,
      enProceso: 0,
      firmadas: 0,
      canceladas: 0
    },
    laudosEmitidos: 0,
    usuarios: {
      total: 1,
      admins: 1,
      radiologos: 0,
      clinicas: 0
    }
  };

  return (
    <div className="admin-dashboard-container">
      <header className="welcome-section">
        <h1>Sea bienvenido!</h1>
        <h2 className="brand-logo" style={{ textTransform: 'capitalize' }}>
          {userName}
        </h2>
      </header>

      <section className="dashboard-section">
        <h3 className="section-title">Información operacional</h3>
        <div className="cards-grid">
          
          {/* TARJETA DE SOLICITUDES ACTUALIZADA */}
          <div className="info-card border-blue">
            <span className="card-label">Solicitudes</span>
            <div className="card-body">
              <span className="main-val">{stats.solicitudes.general} General</span>
              <div style={{ marginTop: '10px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                <span className="sub-val gray">{stats.solicitudes.pendientes} Pendientes</span>
                <span className="sub-val gray">{stats.solicitudes.enProceso} En proceso</span>
                <span className="sub-val gray">{stats.solicitudes.firmadas} Firmadas</span>
                <span className="sub-val red">{stats.solicitudes.canceladas} Canceladas</span>
              </div>
            </div>
          </div>

          <div className="info-card border-blue">
            <span className="card-label">Laudos emitidos</span>
            <div className="card-body">
              <span className="main-val">{stats.laudosEmitidos}</span>
              <span className="sub-val gray">Este mes</span>
            </div>
          </div>

          <div className="info-card border-blue">
            <span className="card-label">SLA Medio</span>
            <div className="card-body">
              <span className="main-val">00:00</span>
              <span className="sub-val gray">Horas:Minutos</span>
            </div>
          </div>

        </div>
      </section>

      <section className="dashboard-section">
        <h3 className="section-title">Información del sistema</h3>
        <div className="system-grid">
          <div className="system-card">
            <h4>Los usuarios</h4>
            <div className="system-card-content">
              <span className="total-users">{stats.usuarios.total}</span>
              <ul className="user-list">
                <li><span className="dot admin"></span> {stats.usuarios.admins} Administradores</li>
                <li><span className="dot radio"></span> {stats.usuarios.radiologos} Radiólogos</li>
                <li><span className="dot clinic"></span> {stats.usuarios.clinicas} Clínicas</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AdminDashboard;