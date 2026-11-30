# Arquitectura

1. La configuración privada fija las raíces y las fichas editoriales.
2. `scripts/catalog.mjs` valida la ruta, comprueba cada componente, lee solo documentos y metadatos autorizados y normaliza el catálogo. Lee referencias locales sin abrir el índice Git, configuraciones Git, bases de datos ni subprocesos.
3. `scripts/refresh.mjs` conserva el historial y escribe las representaciones locales para Node y el navegador. El JSON mantiene el historial. Las escrituras individuales usan rename desde el mismo directorio.
4. `index.html` y `app.js` muestran fichas, navegación y filtros con texto escapado por el DOM. La demo utiliza un catálogo sintético. En la edición local las rutas apuntan a los atlas existentes.
5. La política CSP prohíbe conexiones, formularios y objetos. Scripts y estilos se cargan del sistema de archivos. Los repositorios remotos se abren mediante enlaces explícitos.

La huella registra cambios en el texto leído. Un cambio en una referencia o un documento no determina por sí mismo qué explicación cambió. Las lecturas presuponen un árbol local no manipulado concurrentemente. Los worktrees con archivo `.git` y el almacenamiento reftable quedan fuera de esta versión.
