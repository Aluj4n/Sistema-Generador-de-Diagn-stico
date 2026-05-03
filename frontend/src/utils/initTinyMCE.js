export const initTinyMCE = (
    config,
    backupTextRef,
    isModifyingPages
) => {
    if (window.tinymce && window.tinymce.get("editor")) {
        window.tinymce.get("editor").remove();
    }
    const script = document.createElement("script");
    script.src = "https://cdn.tiny.cloud/1/pqbfstdhviftgvb3w2isbl7htovo5so5ui9o08w14pds71wx/tinymce/6/tinymce.min.js";
    script.referrerPolicy = "origin";
    
    script.onload = () => {
        // Factor de conversión aproximado: 1 cm = 37.8 px
        const CM_TO_PX = 37.8;
        
        // Convertimos las medidas de cm a px
        const marginTopPx = (config.margenes.top || 2.5) * CM_TO_PX;
        const marginRightPx = (config.margenes.right || 2) * CM_TO_PX;
        const marginBottomPx = (config.margenes.bottom || 2.5) * CM_TO_PX;
        const marginLeftPx = (config.margenes.left || 3) * CM_TO_PX;
        
        const headerHeightPx = (config.alturas.header || 4) * CM_TO_PX;
        const footerHeightPx = (config.alturas.footer || 1.5) * CM_TO_PX;

        // Sumamos el encabezado/pie al margen para que el texto NO pise esas zonas
        const totalPaddingTop = marginTopPx + headerHeightPx;
        const totalPaddingBottom = marginBottomPx + footerHeightPx;

        window.tinymce.init({
            selector: "#editor",
            menubar: false,
            branding: false,
            promotion: false,
            plugins: ["lists", "advlist", "autolink", "link", "table", "fullscreen"],
            toolbar: "undo redo | blocks fontfamily fontsize | bold italic underline | alignleft aligncenter alignright | bullist numlist",
            height: "100%",
            content_style: `
            html, body { background: #e5e5e5; padding: 0; margin: 0; }
            .document { padding: 40px 0; display: flex; flex-direction: column; align-items: center; counter-reset: page-num; }
            .page {
                width: 794px; height: 1123px; 
                padding: ${totalPaddingTop}px ${marginRightPx}px ${totalPaddingBottom}px ${marginLeftPx}px;
                background: white; font-family: "Helvetica", Arial, sans-serif;
                font-size: 11pt; box-shadow: 0 0 20px rgba(0,0,0,0.25);
                margin-bottom: 30px; overflow: hidden; box-sizing: border-box;
                position: relative; counter-increment: page-num;
            }
            .page::before {
                content: "ÁREA DE ENCABEZADO (${config.alturas.header} cm)";
                position: absolute; top: ${marginTopPx}px; left: ${marginLeftPx}px; 
                width: calc(100% - ${marginLeftPx + marginRightPx}px); 
                height: ${headerHeightPx}px;
                background-color: #f8f9fa; border-bottom: 1px dashed #ccc;
                display: flex; align-items: center; justify-content: center;
                color: #aaa; font-size: 12px; pointer-events: none;
            }
            .page::after { 
                content: "ÁREA DE PIE DE PÁGINA (${config.alturas.footer} cm)"; 
                position: absolute; bottom: ${marginBottomPx}px; left: ${marginLeftPx}px; 
                width: calc(100% - ${marginLeftPx + marginRightPx}px); 
                height: ${footerHeightPx}px; 
                background-color: #f8f9fa; border-top: 1px dashed #ccc;
                display: flex; align-items: center; justify-content: center;
                color: #aaa; font-size: 12px; pointer-events: none; 
            }
            .page p { margin: 0 !important; padding: 0 !important; line-height: 1.5; }
            `,
            init_instance_callback: (editor) => {
                if (backupTextRef.current) {
                    editor.setContent(backupTextRef.current);
                    backupTextRef.current = ""; 
                } else {
                    const content = editor.getContent();
                    if (!content.includes('class="page"')) {
                        editor.setContent('<div class="document"><div class="page"><p>&nbsp;</p></div></div>');
                    }
                }
            },
            setup: (editor) => {
                const paginate = () => {
                    if (isModifyingPages.current) return;
                    const body = editor.getBody();
                    const doc = body.querySelector(".document");
                    if (!doc) return;
                    
                    let pages = doc.querySelectorAll(".page");
                    for (let i = 0; i < pages.length; i++) {
                        let currentPage = pages[i];
                        
                        // Si el contenido excede el alto visible de la página, creamos una nueva
                        if (currentPage.scrollHeight > currentPage.clientHeight) {
                            isModifyingPages.current = true;
                            let nextPage = pages[i + 1];
                            if (!nextPage) {
                                nextPage = editor.dom.create("div", { class: "page" });
                                nextPage.innerHTML = "<p>&nbsp;</p>";
                                doc.appendChild(nextPage);
                                pages = doc.querySelectorAll(".page");
                            }
                            
                            // Movemos el último elemento a la siguiente página
                            let lastNode = currentPage.lastChild;
                            if(lastNode) nextPage.prepend(lastNode);
                        }
                    }
                    setTimeout(() => { isModifyingPages.current = false; }, 50);
                };

                editor.on("keydown", (e) => {
                    if (e.keyCode === 8) { 
                        const body = editor.getBody();
                        const firstPage = body.querySelector(".page");
                        const firstParagraph = firstPage ? firstPage.querySelector("p") : null;
                        
                        if (firstParagraph && editor.selection.getNode() === firstParagraph) {
                            const range = editor.selection.getRng();
                            if (range.startOffset === 0 && range.collapsed) {
                                e.preventDefault(); 
                            }
                        }
                    }
                });

                editor.on("keyup", (e) => {
                    if (e.keyCode === 8 || e.keyCode === 46) {
                        const body = editor.getBody();
                        const pageExists = body.querySelector(".page");

                        if (!pageExists) {
                            editor.setContent('<div class="document"><div class="page"><p>&nbsp;</p></div></div>');
                            const newP = editor.getBody().querySelector('p');
                            if (newP) {
                                editor.selection.select(newP, true);
                                editor.selection.collapse(true);
                            }
                        }
                        return; 
                    }
                    paginate();
                });

                editor.on("PastePostProcess", () => setTimeout(paginate, 100));
            },
        });
    };
    document.body.appendChild(script);
}