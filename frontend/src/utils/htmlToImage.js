import html2canvas from 'html2canvas';

/**
 * Dibuja HTML fuera de pantalla y lo devuelve como PNG (data URL)
 * @param {string} htmlContent - Contenido HTML a convertir
 * @param {number} ancho - Ancho del documento en píxeles
 */
export const capturarHTML = async (htmlContent, ancho = 680) => {
  const container = document.createElement('div');
  container.innerHTML = htmlContent;
  Object.assign(container.style, {
    position: 'absolute',
    left: '-9999px',
    top: '0',
    width: `${ancho}px`,
    backgroundColor: '#ffffff',
  });
  document.body.appendChild(container);
  try {
    const canvas = await html2canvas(container, {
      scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false, scrollX: 0, scrollY: 0,
    });
    return canvas.toDataURL('image/png');
  } finally {
    container.remove();
  }
};

/**
 * Descarga como PNG un elemento que ya está en pantalla
 * @param {HTMLElement} elemento - Elemento a capturar
 * @param {string} fileName - Nombre del archivo (sin extensión)
 * @param {(el: Element) => boolean} ignorar - Elementos que no deben salir en la imagen
 */
export const descargarElementoComoImagen = async (elemento, fileName, ignorar = () => false) => {
  const canvas = await html2canvas(elemento, {
    scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false, ignoreElements: ignorar,
    // La imagen sale siempre en modo claro, para que se lea bien al compartirla o imprimirla
    onclone: (doc, clon) => {
      doc.querySelectorAll('[data-theme]').forEach((el) => el.setAttribute('data-theme', 'light'));
      const estilo = doc.createElement('style');
      estilo.textContent = '*, *::before, *::after { transition: none !important; }';
      doc.head.appendChild(estilo);
      clon.style.backgroundColor = '#ffffff';
      clon.style.color = '#0f172a';
    },
  });
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('No se pudo generar la imagen');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${fileName}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

/**
 * Convierte HTML a imagen PNG y la descarga
 * @param {string} htmlContent - Contenido HTML a convertir
 * @param {string} fileName - Nombre del archivo a descargar (sin extensión)
 */
export const descargarHTMLComoImagen = async (htmlContent, fileName = 'plantilla') => {
  try {
    // Crear un contenedor temporal
    const container = document.createElement('div');
    container.innerHTML = htmlContent;
    container.style.position = 'absolute';
    container.style.left = '-9999px';
    container.style.width = '800px';
    container.style.backgroundColor = '#ffffff';
    container.style.padding = '20px';
    
    document.body.appendChild(container);

    // Convertir a imagen con html2canvas
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
    });

    // Remover el contenedor temporal
    document.body.removeChild(container);

    // Convertir canvas a blob y descargar
    canvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${fileName}_${new Date().toISOString().split('T')[0]}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 'image/png');
  } catch (error) {
    console.error('Error descargando imagen:', error);
    throw error;
  }
};

/**
 * Convierte HTML a imagen PDF
 * @param {string} htmlContent - Contenido HTML a convertir
 * @param {string} fileName - Nombre del archivo a descargar (sin extensión)
 */
export const descargarHTMLComoPDF = async (htmlContent, fileName = 'plantilla') => {
  try {
    const container = document.createElement('div');
    container.innerHTML = htmlContent;
    container.style.position = 'absolute';
    container.style.left = '-9999px';
    container.style.width = '800px';
    container.style.backgroundColor = '#ffffff';
    container.style.padding = '20px';
    
    document.body.appendChild(container);

    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
    });

    document.body.removeChild(container);

    canvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${fileName}_${new Date().toISOString().split('T')[0]}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 'image/png');
  } catch (error) {
    console.error('Error descargando archivo:', error);
    throw error;
  }
};
