import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './CuentasAcceso.css'; 
import './Navbar.css';
import RegistrarUsuarioModal from '../components/RegistrarUsuarioModal'; 

const CuentasAcceso = () => {
  const [usuarios, setUsuarios] = useState([]);
  const [filtro, setFiltro] = useState('All');
  const [isExpanded, setIsExpanded] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [usuarioAEditar, setUsuarioAEditar] = useState(null);

  useEffect(() => {
    fetchUsuarios();
  }, []);

  const fetchUsuarios = async () => {
    try {
      const res = await axios.get('http://localhost:8000/api/usuarios');
      setUsuarios(res.data);
    } catch (error) {
      console.error("Error cargando usuarios:", error);
    }
  };

  const abrirEdicion = (usuario) => {
    setUsuarioAEditar(usuario);
    setShowForm(true);
  };

  const cerrarModal = () => {
    setUsuarioAEditar(null);
    setShowForm(false);
  };

  const contarRol = (rol) => usuarios.filter(u => u.Rol === rol).length;

  return (
    <div className="layout-cuentas-acceso">
      <aside 
        onMouseEnter={() => setIsExpanded(true)}
        onMouseLeave={() => setIsExpanded(false)}
        className={`sidebar-dinamico ${isExpanded ? 'expandido' : 'colapsado'}`}
      >
        <div className="sidebar-header">{isExpanded ? 'VER USUARIOS' : '🔍'}</div>
        <ul className="sidebar-list">
          {[
            { id: 'All', label: 'Todos', icon: '👤', count: usuarios.length },
            { id: 'Admin', label: 'Administradores', icon: '🛡️', count: contarRol('Admin') },
            { id: 'Radiólogo', label: 'Radiólogos', icon: '🩺', count: contarRol('Radiólogo') },
            { id: 'Clínica', label: 'Clínicas', icon: '🏥', count: contarRol('Clínica') }
          ].map((item) => (
            <li 
              key={item.id}
              className={`sidebar-item ${filtro === item.id ? 'active' : ''}`}
              onClick={() => setFiltro(item.id)}
            >
              <span className="sidebar-icon">{item.icon}</span>
              {isExpanded && (
                <div className="sidebar-content">
                  <span className="sidebar-label">{item.label}</span>
                  <span className="sidebar-count">{item.count}</span>
                </div>
              )}
            </li>
          ))}
        </ul>
      </aside>

      <main className="tabla-scroll-container">
        <div className="table-container">
          <table className="tabla-usuarios-lees">
            <thead>
              <tr>
                <th className="text-center">ID</th>
                <th>Email</th>
                <th className="text-center">Rol</th>
                <th>Nombre Completo</th>
                <th className="text-center">Fecha Registro</th>
                <th className="text-center">Referencia ID</th> {/* MOVIDO AQUÍ */}
                <th className="text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuarios
                .filter(u => filtro === 'All' || u.Rol === filtro)
                .map((u) => (
                <tr key={u.UsuarioID} className="row-hover">
                  <td className="text-center font-bold">{u.UsuarioID}</td>
                  <td>{u.Email}</td>
                  <td className="text-center">
                    <span className={`badge-rol ${u.Rol.toLowerCase()}`}>{u.Rol}</span>
                  </td>
                  <td>{u.NombreUsuario || '---'}</td>
                  <td className="text-center">
                    {u.FechaRegistroUsuario ? new Date(u.FechaRegistroUsuario).toLocaleDateString() : '---'}
                  </td>
                  <td className="text-center">{u.ReferenciaID || 'N/A'}</td> {/* MOVIDO AQUÍ */}
                  <td className="text-center">
                    <button 
                      className="btn-edit-modern" 
                      onClick={() => abrirEdicion(u)}
                    >
                      Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button className="btn-registrar-usuarios-fijo" onClick={() => setShowForm(true)}>
          Nuevo Usuario
        </button>
      </main>

      {showForm && (
        <RegistrarUsuarioModal 
          usuarioData={usuarioAEditar} 
          onClose={cerrarModal} 
          onSuccess={() => { fetchUsuarios(); cerrarModal(); }}
        />
      )}
    </div>
  );
};

export default CuentasAcceso;