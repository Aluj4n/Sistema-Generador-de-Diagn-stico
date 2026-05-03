import React, { useState, useEffect } from "react";
import "./ConfigModal.css";

const CAMPOS_DISPONIBLES = [
  { id: "nombre_paciente", label: "Nombre del Paciente" },
  { id: "dni", label: "DNI" },
  { id: "fecha_nacimiento", label: "Fecha de Nacimiento" },
  { id: "sexo", label: "Sexo" },
  { id: "fecha_estudio", label: "Fecha de Estudio" },
  { id: "nombre_estudio", label: "Nombre del Estudio" },
  { id: "medico_solicitante", label: "Médico Solicitante" }
];

const ConfigModal = ({ onClose, onSave }) => {
  const [activeSection, setActiveSection] = useState("campos");
  const [config, setConfig] = useState({
    margenes: { top: 1.5, bottom: 1.5, left: 1.5, right: 1.5 },
    alturas: { header: 3.5, footer: 2.0 },
    htmlHeader: "",
    htmlFooter: `<div style="text-align: center; border-top: 1px solid #000; padding-top: 10px; font-size: 12px; color: #333;">
  <span style="float: left;">Documento Médico Oficial</span>
  <span>Página <span class="pageNumber">1</span></span>
</div>`,
    camposVisibles: ["nombre_paciente", "dni", "fecha_estudio"],
    logoHeader: null,
    logoFooter: null
  });

  useEffect(() => {
    const savedConfig = localStorage.getItem("reportConfig");
    if (savedConfig) setConfig(JSON.parse(savedConfig));
  }, []);

  // --- NUEVA FUNCIÓN PARA CARGAR IMÁGENES ---
  const handleLogoUpload = (e, field) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setConfig(prev => ({ ...prev, [field]: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleNumberChange = (sec, field, val) => 
    setConfig(prev => ({ ...prev, [sec]: { ...prev[sec], [field]: parseFloat(val) || 0 } }));

  const handleHtmlChange = (field, val) => 
    setConfig(prev => ({ ...prev, [field]: val }));

  const handleFieldToggle = (id) => setConfig(prev => {
      const current = prev.camposVisibles;
      return current.includes(id) 
        ? { ...prev, camposVisibles: current.filter(x => x !== id) } 
        : { ...prev, camposVisibles: [...current, id] };
  });

  const handleSaveInternal = () => { 
    localStorage.setItem("reportConfig", JSON.stringify(config)); 
    onSave(); 
    onClose(); 
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
            <h3>⚙️ Configuración del Informe</h3>
            <button className="close-btn" onClick={onClose}>&times;</button>
        </div>
        
        <div className="modal-container">
            <aside className="modal-sidebar">
                <nav>
                    <button className={activeSection === 'campos' ? 'active' : ''} onClick={() => setActiveSection('campos')}>📋 Campos</button>
                    <button className={activeSection === 'margenes' ? 'active' : ''} onClick={() => setActiveSection('margenes')}>📏 Márgenes</button>
                    <button className={activeSection === 'tamanos' ? 'active' : ''} onClick={() => setActiveSection('tamanos')}>📐 Tamaños</button>
                    <button className={activeSection === 'html_header' ? 'active' : ''} onClick={() => setActiveSection('html_header')}>🎨 Encabezado</button>
                    <button className={activeSection === 'html_footer' ? 'active' : ''} onClick={() => setActiveSection('html_footer')}>🖌️ Pie de Pág.</button>
                </nav>
            </aside>

            <main className="modal-form-area">
                {activeSection === 'campos' && (
                    <div className="grid-check-modal">
                        {CAMPOS_DISPONIBLES.map(field => (
                            <label key={field.id} className={`check-card ${config.camposVisibles.includes(field.id) ? 'active' : ''}`}>
                                <input type="checkbox" checked={config.camposVisibles.includes(field.id)} onChange={() => handleFieldToggle(field.id)} />
                                <span>{field.label}</span>
                            </label>
                        ))}
                    </div>
                )}

                {activeSection === 'margenes' && (
                    <div className="grid-inputs">
                        <div className="input-group"><label>Superior (cm)</label><input type="number" step="0.1" value={config.margenes.top} onChange={(e) => handleNumberChange("margenes", "top", e.target.value)} /></div>
                        <div className="input-group"><label>Inferior (cm)</label><input type="number" step="0.1" value={config.margenes.bottom} onChange={(e) => handleNumberChange("margenes", "bottom", e.target.value)} /></div>
                        <div className="input-group"><label>Izquierda (cm)</label><input type="number" step="0.1" value={config.margenes.left} onChange={(e) => handleNumberChange("margenes", "left", e.target.value)} /></div>
                        <div className="input-group"><label>Derecha (cm)</label><input type="number" step="0.1" value={config.margenes.right} onChange={(e) => handleNumberChange("margenes", "right", e.target.value)} /></div>
                    </div>
                )}

                {activeSection === 'tamanos' && (
                    <div className="grid-inputs">
                        <div className="input-group"><label>Alto Encabezado (cm)</label><input type="number" step="0.1" value={config.alturas.header} onChange={(e) => handleNumberChange("alturas", "header", e.target.value)} /></div>
                        <div className="input-group"><label>Alto Pie (cm)</label><input type="number" step="0.1" value={config.alturas.footer} onChange={(e) => handleNumberChange("alturas", "footer", e.target.value)} /></div>
                    </div>
                )}

                {(activeSection === 'html_header' || activeSection === 'html_footer') && (
                    <div className="editor-section">
                        {/* SECCIÓN DE CARGA DE IMAGEN */}
                        <div className="logo-upload-box">
                            <label className="section-label">
                                {activeSection === 'html_header' ? '📸 Logo del Encabezado' : '📸 Logo del Pie'}
                            </label>
                            <input 
                                type="file" 
                                accept="image/*" 
                                onChange={(e) => handleLogoUpload(e, activeSection === 'html_header' ? "logoHeader" : "logoFooter")} 
                                className="input-file-config"
                            />
                            {/* Vista previa de la imagen cargada */}
                            {(activeSection === 'html_header' ? config.logoHeader : config.logoFooter) && (
                                <div className="logo-preview-small">
                                    <img 
                                        src={activeSection === 'html_header' ? config.logoHeader : config.logoFooter} 
                                        alt="Preview" 
                                        style={{ maxHeight: '60px', marginTop: '10px', borderRadius: '4px', border: '1px solid #ddd' }}
                                    />
                                    <button 
                                        className="btn-delete-small"
                                        onClick={() => setConfig(prev => ({ ...prev, [activeSection === 'html_header' ? "logoHeader" : "logoFooter"]: null }))}
                                    >
                                        Eliminar
                                    </button>
                                </div>
                            )}
                        </div>

                        <label className="section-label" style={{ marginTop: '20px' }}>Editor HTML</label>
                        <textarea 
                            className="html-code-editor" 
                            value={activeSection === 'html_header' ? config.htmlHeader : config.htmlFooter} 
                            onChange={(e) => handleHtmlChange(activeSection === 'html_header' ? "htmlHeader" : "htmlFooter", e.target.value)}
                        />
                        <label className="section-label">Vista Previa Texto</label>
                        <div className="preview-container" dangerouslySetInnerHTML={{ __html: activeSection === 'html_header' ? config.htmlHeader : config.htmlFooter }} />
                    </div>
                )}
            </main>
        </div>

        <div className="modal-footer">
            <button className="btn-secondary" onClick={onClose}>Cancelar</button>
            <button className="btn-save-main" onClick={handleSaveInternal}>Guardar Cambios</button>
        </div>
      </div>
    </div>
  );
};

export default ConfigModal;