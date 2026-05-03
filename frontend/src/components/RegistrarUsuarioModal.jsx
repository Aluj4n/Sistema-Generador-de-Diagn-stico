import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './RegistrarUsuarioModal.css';

const RegistrarUsuarioModal = ({ usuarioData, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    password: '',
    rol: 'Radiólogo',
    referenciaId: ''
  });

  const [error, setError] = useState('');

  useEffect(() => {
    if (usuarioData) {
      setFormData({
        nombre: usuarioData.NombreUsuario || '',
        email: usuarioData.Email || '',
        rol: usuarioData.Rol || 'Radiólogo',
        referenciaId: usuarioData.ReferenciaID || '', 
        password: ''
      });
    }
  }, [usuarioData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.email.toLowerCase().endsWith('@lees.com')) {
      setError('Error: El email debe ser corporativo (@lees.com)');
      return;
    }

    const payload = {
      ...formData,
      referenciaId: formData.rol === 'Administrador' ? null : parseInt(formData.referenciaId)
    };

    try {
      if (usuarioData) {
        await axios.put(`http://localhost:8000/api/usuarios/actualizar/${usuarioData.UsuarioID}`, payload);
        alert("¡Usuario actualizado en SQL Server!");
      } else {
        await axios.post('http://localhost:8000/api/usuarios/registrar', payload);
        alert("¡Usuario registrado en SQL Server!");
      }
      onSuccess(); 
    } catch (err) {
      console.error("Error al conectar con la API:", err);
      setError('Error al procesar la solicitud en el servidor');
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-form-container">
        <h3 className="modal-title">
          {usuarioData ? 'Editar Usuario LEES' : 'Nuevo Usuario LEES'}
        </h3>
        
        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit}>
          {/* NOMBRE - BLOQUEADO EN EDICIÓN */}
          <div className="input-group">
            <label>Nombre Completo</label>
            <input 
              type="text" 
              placeholder="Ej: Dr. Juárez" 
              value={formData.nombre}
              required 
              disabled={!!usuarioData}
              className={usuarioData ? "input-readonly" : ""}
              onChange={e => setFormData({...formData, nombre: e.target.value})} 
            />
          </div>

          {/* EMAIL - BLOQUEADO EN EDICIÓN */}
          <div className="input-group">
            <label>Email Corporativo</label>
            <input 
              type="email" 
              placeholder="usuario@lees.com" 
              value={formData.email}
              required 
              disabled={!!usuarioData}
              className={usuarioData ? "input-readonly" : ""}
              onChange={e => {
                setFormData({...formData, email: e.target.value});
                setError('');
              }} 
            />
          </div>

          {/* CONTRASEÑA - SOLO APARECE EN NUEVO USUARIO */}
          {!usuarioData && (
            <div className="input-group">
              <label>Contraseña</label>
              <input 
                type="password" 
                required 
                onChange={e => setFormData({...formData, password: e.target.value})} 
              />
            </div>
          )}

          {/* ROL - BLOQUEADO EN EDICIÓN */}
          <div className="input-group">
            <label>Rol de Sistema</label>
            <select 
              value={formData.rol} 
              disabled={!!usuarioData}
              className={usuarioData ? "input-readonly" : ""}
              onChange={e => setFormData({...formData, rol: e.target.value})}
            >
              <option value="Radiólogo">Radiólogo</option>
              <option value="Administrador">Administrador</option>
              <option value="Clínica">Clínica</option>
            </select>
          </div>

          {/* REFERENCIA ID - SIEMPRE EDITABLE (excepto para Admin) */}
          {formData.rol !== 'Administrador' && (
            <div className="input-group">
              <label>Referencia ID (SQL)</label>
              <input 
                type="number" 
                placeholder={formData.rol === 'Radiólogo' ? "ID del Radiólogo" : "ID de la Clínica"} 
                value={formData.referenciaId}
                required 
                onChange={e => setFormData({...formData, referenciaId: e.target.value})} 
              />
            </div>
          )}

          <div className="modal-actions">
            <button type="button" onClick={onClose} className="btn-cancelar">Cancelar</button>
            <button type="submit" className="btn-guardar">
              {usuarioData ? 'Guardar Cambios' : 'Registrar en SQL'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RegistrarUsuarioModal;