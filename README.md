# PortfolioLab 0.2.0

## Iniciar el portafolio completo en Windows

Haz doble clic en [ABRIR-PORTAFOLIO.cmd](ABRIR-PORTAFOLIO.cmd) para abrir el menú, o en [INICIAR-TODO.cmd](INICIAR-TODO.cmd) para abrir PortfolioLab y lanzar las cinco aplicaciones en ventanas separadas. El lanzador detecta los repositorios hermanos, comprueba runtimes y puertos y no instala dependencias. Requiere PowerShell 7. Consulta la [guía del lanzador](docs/launching-projects.md) para configurar rutas, bases locales y bloqueos.

Catálogo local de ingeniería con navegación, búsqueda, fichas de estudio y acceso a los atlas existentes. Abre `index.html` para usar la demo sintética. La edición local se abre desde `local/index.html`. Ambas funcionan desde el sistema de archivos.

## Estudiar y practicar

Abre **Academia y laboratorio**. Elige un tema y una ruta, resuelve la pregunta, abre pistas si las necesitas y justifica tu respuesta con la rúbrica. En la ruta de optimización, predice un impacto y cambia la capacidad o los casos antes de comparar las estrategias. El modelo didáctico usa una única ventana, hasta ocho casos y plazos enteros. Compara selección exhaustiva y voraz; la planificación de la aplicación de referencia puede incluir ventanas y restricciones adicionales.

**Progreso y notas** distingue lectura declarada, ejercicios comprobados, intentos incorrectos y confianza. **Continuar pendiente** prioriza una lección abierta con trabajo pendiente. Exporta el progreso a JSON antes de cambiar de navegador, copiar la página o borrar datos. El respaldo usa el esquema 1 con registros por ID estable. Importarlo reemplaza todo el progreso, tras validarlo. Exporta primero el progreso actual si quieres conservar ambas copias. Las ediciones local y sintética usan claves independientes y la persistencia de `file://` depende del navegador. Guarda los respaldos de forma privada.

## Actualización

Con Node.js 24 instalado, desde la raíz de PortfolioLab ejecuta:

```powershell
node scripts/refresh.mjs
node --test
```

La primera orden requiere `local/config.json`, `local/approved.json` y `local/editorial.json`. En la instalación de trabajo ya existen. La configuración contiene un objeto `roots` con una ruta explícita por identificador. La lista privada `approved.json` fija la carpeta, la arquitectura y las fuentes adicionales aprobadas por cada identificador. El recolector exige coincidencia con esa lista y directorios hermanos directos de PortfolioLab. El ejemplo distribuible ilustra el formato con un valor ficticio, y la demo funciona sin configuración.

Para repetir el ensayo offline con un navegador Chromium ya instalado, ejecuta `node scripts/smoke-browser.mjs "<ruta absoluta al ejecutable>"`. El ensayo usa únicamente la demo sintética y un perfil temporal.

El catálogo clasifica huellas de documentación permanente, manifiestos, evidencia y coordinación temporal. Un HEAD nuevo registra un cambio de revisión; por sí solo no demuestra que haya cambiado el código de una lección. Las fichas privadas pueden asociar cada lección a una revisión y a huellas concretas mediante `education[lessonId]` con `revision`, `digests` y `code`. Usa `code: true` cuando la lección dependa de ese código. La retirada de un handoff se registra en el historial sin invalidar por sí sola la ficha o las lecciones.

La ficha editorial guarda información redactada y una revisión base. La actualización obtiene disponibilidad, referencias Git locales, enlaces a documentos aprobados y huellas de las fuentes. Una huella o HEAD diferentes señalan contenido que requiere revisión humana. Después de revisar, actualiza la ficha, registra el HEAD revisado en `baseline` y la huella opcional `reviewedDigest` calculada por `sourceDigest(project.sources)` a partir del catálogo, y refresca otra vez. Los datos de las fichas pueden conservar su revisión histórica mientras el proyecto sigue evolucionando.

## Calidad de producto

- [Sistema de diseño y criterios UX/UI](DESIGN.md)
- [Criterios de aceptación de interfaz y accesibilidad](docs/ui-ux-acceptance.md)
- [Integración continua y decisión de despliegue](docs/ci-cd.md)

La comprobación automatizada usa la demo sintética, pruebas Node y Edge headless a 1440×1000 y 390×844. No reemplaza las comprobaciones manuales con teclado, lector de pantalla, zoom y dispositivos reales. La publicación continua permanece deshabilitada: los datos de `local/` y los lanzadores son para uso local.

Pruebas locales: `node --test`, comprobación de sintaxis con `node --check` y, con Edge ya instalado, `node scripts/smoke-browser.mjs "<ruta absoluta a msedge.exe>" desktop` o `mobile`. No se instalan dependencias desde CI.

## Migración y respaldo

El índice anterior permanece en su sitio. Su copia byte a byte, `local/indice-original.html`, sirve como respaldo de contenido. Sus enlaces relativos conservan como referencia el directorio original. La migración inicial llevó los campos de cada ficha a `local/editorial.json` y mantuvo la evidencia Git histórica identificada como tal. Para respaldar datos privados, copia `local/` fuera del árbol distribuible. Para restaurar, recupera la configuración, fichas y `catalog.json` para conservar el historial y vuelve a ejecutar la actualización. Evita ejecuciones concurrentes de refresh.

El historial registra observaciones locales desde la primera actualización. El recolector admite metadatos Git clásicos con directorio `.git`, refs sueltas y `packed-refs`. El árbol de trabajo, la distancia entre hashes distintos y el remoto vivo quedan desconocidos durante el refresh. Las referencias históricas consultadas se muestran únicamente cuando la ficha incluye evidencia. Ejecuta `git status --short --branch` manualmente en un proyecto para comprobar su árbol de trabajo.

## Distribución

Distribuye los archivos de demostración y el código. `local/` está excluido de Git e incluye catálogo, rutas, fichas privadas y copia del índice. Antes de compartir un paquete, comprueba su lista de archivos y excluye también `local/` en el empaquetado manual. La rama de aprendizaje y los laboratorios posteriores figuran en el roadmap.
