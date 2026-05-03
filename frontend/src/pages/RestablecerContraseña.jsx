import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Login.css'; // Reutilizamos el CSS para mantener la estética

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');

  const handleReset = (e) => {
    e.preventDefault();
    console.log("Enviando correo a:", email);
    // Aquí irá tu lógica de Node.js después
  };

  return (
    <div className="login-container">
      <div className="login-left">
        <div className="login-form-container">
          <h1 className="logo-text">LEES</h1>
          <form className="login-form" onSubmit={handleReset}>
            <input 
              type="email" 
              placeholder="Email" 
              className="login-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <button type="submit" className="login-button">Restablecer contraseña</button>
            <button 
              type="button" 
              className="login-button" 
              style={{backgroundColor: '#6c757d', marginTop: '-10px'}} 
              onClick={() => navigate('/')}
            >
              Volver
            </button>
          </form>
        </div>
      </div>
      <div className="login-right">
        <div className="welcome-content">
          <h2>Para restablecer su contraseña ingrese el correo electrónico.</h2>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;