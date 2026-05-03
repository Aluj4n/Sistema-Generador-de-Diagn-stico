import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Layout from './pages/Layout';
import CrearSolicitud from './pages/CrearSolicitud'; 
import Solicitudes from './pages/Solicitudes'; // Esta es la técnica (DB)
import ListaSolicitudes from './pages/ListaSolicitudes'; // <--- IMPORTAMOS LA OPERATIVA
import CuentasAcceso from './pages/CuentasAcceso';
import RestablecerContraseña from './pages/RestablecerContraseña';
import GenerarInforme from './pages/GenerarInforme';
import AdminDashboard from './pages/AdminDashboard';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* RUTAS DE INICIO */}
        <Route path="/" element={<Login />} />
        <Route path="/restablecer-contrasena" element={<RestablecerContraseña />} />
        
        {/* RUTAS CON EL NAVBAR (DENTRO DEL LAYOUT) */}
        <Route element={<Layout />}>
          
          {/* VISTA PARA CLÍNICA */}
          <Route path="/vision-general" element={<CrearSolicitud />} />
          
          {/* ESTA ES LA PESTAÑA TÉCNICA (ADMIN) O BANDEJA PARA OTROS ROLES */}
          <Route path="/solicitudes" element={<Solicitudes />} /> 
          
          {/* --- NUEVA RUTA OPERATIVA PARA EL ADMIN --- */}
          <Route path="/lista-solicitudes" element={<ListaSolicitudes />} /> 
          
          <Route path="/generar-informe" element={<GenerarInforme />} />
          <Route path="/admin-dashboard" element={<AdminDashboard />} />
          <Route path="/cuentas-acceso" element={<CuentasAcceso />} /> 
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;