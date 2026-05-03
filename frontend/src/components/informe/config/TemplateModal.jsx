import React, { useState, useEffect } from "react";
import { apiLocal } from "../../../api/axios"; 
import "./TemplateModal.css"; 

const TemplateModal = ({ onClose, currentContent, onLoadTemplate }) => {
    const [plantillas, setPlantillas] = useState([]);
    const [busqueda, setBusqueda] = useState("");
    const [nombreNueva, setNombreNueva] = useState("");

    useEffect(() => { cargarPlantillas(); }, []);

    const cargarPlantillas = async () => {
        try {
            const res = await apiLocal.get("/templates/");
            setPlantillas(res.data);
        } catch (error) { console.error("Error", error); }
    };

    const handleSave = async () => {
        if (!nombreNueva.trim()) return alert("Nombre requerido");
        try {
            await apiLocal.post("/templates/", { name: nombreNueva, content: currentContent });
            setNombreNueva("");
            cargarPlantillas();
        } catch (err) { alert("Error al guardar"); }
    };

    const filtradas = plantillas.filter(p => p.name.toLowerCase().includes(busqueda.toLowerCase()));

    return (
        <div className="modal-overlay">
            <div className="modal-content template-container">
                <div className="modal-header">
                    <h3>💾 Mis Plantillas de Informe</h3>
                    <button className="close-btn" onClick={onClose}>×</button>
                </div>
                <div className="modal-body">
                    <div className="save-box">
                        <input type="text" placeholder="Nombre (Ej: RX TORAX NORMAL)" value={nombreNueva} onChange={(e) => setNombreNueva(e.target.value)} />
                        <button className="btn-save-template" onClick={handleSave}>Guardar Actual</button>
                    </div>
                    <input type="text" className="search-bar" placeholder="🔍 Buscar plantilla..." onChange={(e) => setBusqueda(e.target.value)} />
                    <div className="template-list-scroll">
                        {filtradas.map(p => (
                            <div key={p.id} className="template-item-card">
                                <div className="template-info">
                                    <span className="template-icon">📄</span>
                                    <span className="template-name">{p.name}</span>
                                </div>
                                <div className="template-actions">
                                    <button className="btn-load-template" onClick={() => { onLoadTemplate(p.content); onClose(); }}>Cargar</button>
                                    <button className="btn-delete-template" onClick={async () => { if(window.confirm("¿Eliminar?")) { await apiLocal.delete(`/templates/${p.id}`); cargarPlantillas(); } }}>🗑️</button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TemplateModal;