# PortfolioLab 0.1.0

Catálogo local de ingeniería con navegación, búsqueda, fichas de estudio y acceso a los atlas existentes. Abre `index.html` para usar la demo sintética. La edición local se abre desde `local/index.html`. Ambas funcionan desde el sistema de archivos.

## Actualización

Con Node.js 24 instalado, desde la raíz de PortfolioLab ejecuta:

```powershell
node scripts/refresh.mjs
node --test
```

La primera orden requiere `local/config.json`, `local/approved.json` y `local/editorial.json`. En la instalación de trabajo ya existen. La configuración contiene un objeto `roots` con una ruta explícita por identificador. La lista privada `approved.json` fija la carpeta, la arquitectura y las fuentes adicionales aprobadas por cada identificador. El recolector exige coincidencia con esa lista y directorios hermanos directos de PortfolioLab. El ejemplo distribuible ilustra el formato con un valor ficticio, y la demo funciona sin configuración.

Para repetir el ensayo offline con un navegador Chromium ya instalado, ejecuta `node scripts/smoke-browser.mjs "<ruta absoluta al ejecutable>"`. El ensayo usa únicamente la demo sintética y un perfil temporal.

La ficha editorial guarda información redactada y una revisión base. La actualización obtiene disponibilidad, referencias Git locales, enlaces a documentos aprobados y huellas de las fuentes. Una huella o HEAD diferentes señalan contenido que requiere revisión humana. Después de revisar, actualiza la ficha, registra el HEAD revisado en `baseline` y la huella opcional `reviewedDigest` calculada por `sourceDigest(project.sources)` a partir del catálogo, y refresca otra vez. Los datos de las fichas pueden conservar su revisión histórica mientras el proyecto sigue evolucionando.

## Migración y respaldo

El índice anterior permanece en su sitio. Su copia byte a byte, `local/indice-original.html`, sirve como respaldo de contenido. Sus enlaces relativos conservan como referencia el directorio original. La migración inicial llevó los campos de cada ficha a `local/editorial.json` y mantuvo la evidencia Git histórica identificada como tal. Para respaldar datos privados, copia `local/` fuera del árbol distribuible. Para restaurar, recupera la configuración, fichas y `catalog.json` para conservar el historial y vuelve a ejecutar la actualización. Evita ejecuciones concurrentes de refresh.

El historial registra observaciones locales desde la primera actualización. El recolector admite metadatos Git clásicos con directorio `.git`, refs sueltas y `packed-refs`. El árbol de trabajo, la distancia entre hashes distintos y el remoto vivo quedan desconocidos durante el refresh. Las referencias históricas consultadas se muestran únicamente cuando la ficha incluye evidencia. Ejecuta `git status --short --branch` manualmente en un proyecto para comprobar su árbol de trabajo.

## Distribución

Distribuye los archivos de demostración y el código. `local/` está excluido de Git e incluye catálogo, rutas, fichas privadas y copia del índice. Antes de compartir un paquete, comprueba su lista de archivos y excluye también `local/` en el empaquetado manual. La rama de aprendizaje y los laboratorios posteriores figuran en el roadmap.
