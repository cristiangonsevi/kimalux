# Especificación de Nuevas Funcionalidades — OndaSello

Este documento define las próximas mejoras para **OndaSello**, manteniendo su arquitectura **100% local en el navegador** (sin servidores ni subidas a la nube).

---

## 1. Privacidad y Metadatos
### Eliminar metadatos (EXIF / IPTC / XMP)
- **Objetivo**: Garantizar que las imágenes exportadas no contengan ubicación GPS, modelo de cámara, fecha de captura ni software de edición.
- **Comportamiento**:
  - Al renderizar mediante `<canvas>`, los metadatos originales se descartan automáticamente.
  - Mostrar un indicador/estado en la barra o panel de exportación: *"Metadatos EXIF eliminados"*.
  - Opción en el panel para confirmar/activar la limpieza estricta al exportar.

---

## 2. Contenido Dinámico y Pie de Página
### Fecha y hora automática
- **Objetivo**: Permitir estampar la fecha y/o hora actual de forma dinámica para trazabilidad de documentos compartidos.
- **Comportamiento**:
  - Soporte de variables en el campo de texto: `{FECHA}` (ej. `07/12/2026`) y `{HORA}` (ej. `21:57`).
  - Botón rápido o chip para insertar `{FECHA}` en el texto actual.

### Pie de página con marca y versión
- **Objetivo**: Añadir opcionalmente una franja discreta en la parte inferior de la imagen exportada (estilo *"Hecho con OndaSello · v1.0"*).
- **Comportamiento**:
  - Toggle **"Incluir pie de página"** en el panel de exportación/geometría.
  - Texto configurable o predeterminado: `Hecho con OndaSello · v1.0` junto con el texto de la marca o fecha.
  - Escalado proporcional al tamaño real de la imagen para mantener legibilidad.

---

## 3. Herramientas de Vista y Legibilidad
### Vista comparativa (Antes / Después)
- **Objetivo**: Permitir inspeccionar el documento original frente al resultado con marca de agua.
- **Comportamiento**:
  - Botón de alternancia **"Comparar"** en la barra inferior del lienzo.
  - Control deslizante vertical interactivo sobre la vista previa: izquierda muestra la imagen original limpia, derecha muestra la imagen con marca de agua.

### Desplazamiento y Aclarado Selectivo de Zona (Pincel / Máscara)
- **Objetivo**: Poder aclarar o reducir la opacidad de la marca de agua **únicamente en una zona específica** (por ejemplo, encima de un nombre, folio o firma que necesite leerse con claridad), sin debilitar la protección en el resto del documento.
- **Comportamiento**:
  - Herramienta **"Aclarar zona"** (pincel o rectángulo/círculo arrastrable sobre el lienzo).
  - Control de **radio/tamaño del pincel** y **nivel de aclarado** (ej. reducir opacidad local al `10%` o `0%`).
  - Botón para limpiar las zonas aclaradas.
  - Las coordenadas de la máscara se guardan normalizadas (`0..1`) para aplicarse con precisión tanto en la vista previa como en la exportación a resolución nativa.

---

## 4. Productividad y Flujo de Trabajo
### Procesamiento por lotes (Batch)
- **Objetivo**: Aplicar la misma configuración de marca de agua a múltiples imágenes en una sola operación.
- **Comportamiento**:
  - Permitir seleccionar o arrastrar múltiples archivos (`<input multiple>`).
  - Mostrar una barra o lista compacta de miniaturas para previsualizar cada imagen con los ajustes actuales.
  - Botón **"Descargar todo (.zip)"** (generado 100% en el navegador, por ejemplo con JSZip) o descarga secuencial.

### Guardar presets en `localStorage`
- **Objetivo**: Reutilizar configuraciones frecuentes sin tener que ajustar todos los sliders cada vez.
- **Comportamiento**:
  - Sección **"Mis Presets"** para guardar la configuración actual con un nombre (ej. *"INE / Pasaporte"*, *"Contrato"*, *"Foto producto"*).
  - Almacenamiento persistente en `localStorage` bajo una clave dedicada (ej. `ondasello_presets_v1`).
  - Acciones: **Cargar preset**, **Sobrescribir** y **Eliminar**.
