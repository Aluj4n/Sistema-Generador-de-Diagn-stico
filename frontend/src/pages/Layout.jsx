import React from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';

const Layout = () => {
  const navigate = useNavigate();
  
  const rawRol = localStorage.getItem('userRol') || '';
  const userRol = rawRol.toLowerCase().trim()
                  .normalize("NFD").replace(/[\u0300-\u036f]/g, ""); 

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  return (
    <div style={{ fontFamily: 'Arial, sans-serif' }}>
      <nav style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        padding: '15px 30px', 
        borderBottom: '1px solid #ddd', 
        alignItems: 'center',
        backgroundColor: '#fff'
      }}>
        {/* LOGO */}
        <div style={{ color: '#0d6efd', fontSize: '24px', fontWeight: 'bold' }}>LEES</div>
        
        {/* LINKS (Centro) con Lógica de Roles */}
        <div className="nav-links" style={{ display: 'flex', gap: '40px' }}>
          
          {/* CASO 1: ADMINISTRADOR */}
          {(userRol === 'administrador' || userRol === 'admin') && (
            <>
              <Link to="/admin-dashboard" className="nav-link-item">Dashboard</Link>
              <Link to="/lista-solicitudes" className="nav-link-item" style={{fontWeight: 'bold', color: '#0d6efd'}}>Lista de Solicitudes</Link>
              <Link to="/solicitudes" className="nav-link-item">Solicitudes</Link>
              <Link to="/cuentas-acceso" className="nav-link-item">Cuentas de Acceso</Link>
            </>
          )}

          {/* CASO 2: CLÍNICA */}
          {userRol === 'clinica' && (
            <>
              <Link to="/vision-general" className="nav-link-item">Crear Solicitud</Link>
              <Link to="/lista-solicitudes" className="nav-link-item">Mis Solicitudes</Link>
            </>
          )}

          {/* CASO 3: RADIÓLOGO - ACTUALIZADO A LISTA DE SOLICITUDES */}
          {userRol === 'radiologo' && (
            <>
              <Link to="/lista-solicitudes" className="nav-link-item">Lista de Solicitudes</Link>
              <Link to="/generar-informe" className="nav-link-item">Generar informe</Link>
            </>
          )}
          
        </div>

        {/* BOTÓN SALIR */}
        <div>
          <button 
            onClick={handleLogout} 
            style={btnExitStyle}
            onMouseOver={(e) => { e.target.style.backgroundColor = '#dc3545'; e.target.style.color = 'white'; }}
            onMouseOut={(e) => { e.target.style.backgroundColor = 'transparent'; e.target.style.color = '#dc3545'; }}
          >
            Salir
          </button>
        </div>
      </nav>

      {/* CONTENIDO */}
      <main style={{ padding: '20px', backgroundColor: '#f9f9f9', minHeight: 'calc(100vh - 70px)' }}>
        <Outlet />
      </main>
    </div>
  );
};

const btnExitStyle = {
  cursor: 'pointer', 
  border: '1px solid #dc3545', 
  borderRadius: '5px', 
  background: 'transparent', 
  color: '#dc3545',
  padding: '6px 15px',
  fontWeight: 'bold',
  transition: '0.3s'
};

export default Layout;