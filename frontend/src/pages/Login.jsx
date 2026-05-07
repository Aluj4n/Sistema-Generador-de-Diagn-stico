import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiLocal } from '../api/axios'; 
import './Login.css';
//Libreria Recaptcha
import ReCAPTCHA from 'react-google-recaptcha';

const Login = () => {
  const navigate = useNavigate();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  //variable de estado que inicoia en false
  const [captchaValido, setCaptchaValido] = useState(false);

  // 1. EFECTO: Si ya hay sesión activa, saltamos el login automáticamente
  useEffect(() => {
    const checkSession = async () => {
      try {
        const response = await apiLocal.get('/auth/check');
        if (response.data.authenticated) {
          // Al recuperar sesión, también nos aseguramos de tener el ID
          if (response.data.referenciaId) {
            localStorage.setItem('userId', response.data.referenciaId);
          }
          redirigirPorRol(response.data.rol);
        }
      } catch (err) {
        console.log("No hay sesión activa");
      }
    };
    checkSession();
  }, []);

  // Función maestra de redirección
  const redirigirPorRol = (rol) => {
    const rolLimpio = rol?.toLowerCase()
                          .trim()
                          .normalize("NFD")
                          .replace(/[\u0300-\u036f]/g, ""); 

    if (rolLimpio === 'administrador' || rolLimpio === 'admin') {
      navigate('/admin-dashboard'); 
    } else if (rolLimpio === 'clinica') {
      navigate('/vision-general'); 
    } else if (rolLimpio === 'radiologo') {
      // Redirección corregida a la lista
      navigate('/lista-solicitudes'); 
    } else {
      navigate('/lista-solicitudes');
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    // si el usuario no hace el captcha, aprarecera el siguiente mensaje
    if (!captchaValido) {
      alert("Completa el captcha para continuar.");
      return;
    }

    try {
      const response = await apiLocal.post('/auth/login', {
        email: email,
        password: password,
        remember_me: rememberMe 
      });

      if (response.status === 200) {
        // --- GUARDADO DE DATOS CRÍTICOS ---
        localStorage.setItem('userName', response.data.nombre);
        localStorage.setItem('userRol', response.data.rol);
        
        // Guardamos como 'userId' para que ListaSolicitudes lo reconozca
        // Usamos referenciaId que es el que viene de tu backend
        if (response.data.referenciaId) {
            localStorage.setItem('userId', response.data.referenciaId);
        }

        redirigirPorRol(response.data.rol);
      }
    } catch (error) {
      const mensajeError = error.response?.data?.detail || "Error de credenciales o servidor";
      alert(mensajeError);
    }
  };

  //si usuario realiza el captcha, se envia el token y cambia a estado true
  const onCaptchaChange = (token) => {
    //
    setCaptchaValido(!!token);
  };

  return (
    <div className="login-container">
      <div className="login-left">
        <div className="login-form-container">
          <h1 className="logo-text">LEES</h1>
          
          <form className="login-form" onSubmit={handleLogin}>
            <input 
              type="email" 
              name="email" 
              autoComplete="username" 
              placeholder="Correo electrónico" 
              className="login-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input 
              type="password" 
              name="password" 
              autoComplete="current-password"
              placeholder="Contraseña" 
              className="login-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
  
            <div style={{ margin: '15px 0', display: 'flex', justifyContent: 'center' }}>
              <ReCAPTCHA
                //"clave de sitio web" captcha
                sitekey="6LdfHd0sAAAAAP1IZxZJDdzBBMhp1flqUAbKUSO5"
                //llamado de funcion
                onChange={onCaptchaChange}
              />
            </div>

            <div className="remember-me">
              <input 
                type="checkbox" 
                id="recuerdame" 
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)} 
              />
              <label htmlFor="recuerdame">Recuérdame</label>
            </div>

            <Link to="/restablecer-contrasena" className="forgot-password">
              ¿Perdiste tu contraseña?
            </Link>
            
            <button type="submit" className="login-button">
              Iniciar sesión
            </button>
          </form>

          <span className="patient-access">Plataforma Integral de Teleradiología</span>
        </div>
      </div>

      <div className="login-right">
        <div className="welcome-content">
          <h2>¡Bienvenido!</h2>
          <p>Inicia sesión para acceder a tu cuenta</p>
        </div>
      </div>
    </div>
  );
};

export default Login;