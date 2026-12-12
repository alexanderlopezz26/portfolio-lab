# Iniciar los proyectos del portafolio

PortfolioLab incluye un lanzador local para Windows. No convierte los repositorios en un único ejecutable: cada producto conserva su runtime, configuración y proceso independiente. El lanzador proporciona un menú común, abre el navegador cuando el servicio responde y deja los logs en una terminal separada por aplicación.

## Inicio rápido

1. Clona o actualiza los repositorios dentro de una misma carpeta principal. La estructura predeterminada detecta estos nombres: AutoPack v1, Decisionops, Docops-qa, InventoryOps, Visionline-edge-qa, PortfolioLab y DevelopAnithing.
2. Abre la carpeta local de PortfolioLab y haz doble clic en ABRIR-PORTAFOLIO.cmd.
3. Selecciona un proyecto o usa la opción 7 para abrir todos los que estén disponibles.
4. Cada servicio se ejecuta en su propia ventana. Para detener una aplicación, vuelve a esa ventana y presiona Ctrl+C.

También puedes hacer doble clic en INICIAR-TODO.cmd para abrir PortfolioLab y lanzar las cinco aplicaciones web en ventanas independientes.

El lanzador requiere PowerShell 7. No instala runtimes, paquetes ni herramientas.

## Direcciones locales

| Proyecto | Dirección predeterminada | Requisito especial |
|---|---|---|
| PortfolioLab | local/index.html si existe; si no, index.html | No necesita servidor |
| InventoryOps | http://127.0.0.1:4310 | Node.js 24.22.3 o posterior dentro de 24.x |
| AutoPack | http://127.0.0.1:8876/?vista=diagnostics | `.venv-core` con Python 3.12–3.15, OpenCV y NumPy; diagnóstico simulado |
| DecisionOps | http://127.0.0.1:8001 | PostgreSQL local 18.7+ y entorno virtual |
| DocOps QA | http://127.0.0.1:8002 | Entorno virtual, PostgreSQL 18 local y Tesseract para OCR |
| VisionLine | http://127.0.0.1:8003 | Entorno virtual y PostgreSQL local dedicado |

DevelopAnything se abre como carpeta/skill. No es una aplicación que se deba iniciar con un servidor.

## Diagnóstico previo

Selecciona **Comprobar rutas y runtimes** desde el menú o ejecuta `pwsh -NoProfile -File scripts/portfolio.ps1 -CheckOnly`. La comprobación es de solo lectura: no inicia servicios, no ejecuta migraciones y no lee contraseñas ni archivos de entorno. Informa qué repositorios, runtimes, binarios y puertos encuentra.

## Qué hace

- Detecta los repositorios hermanos mediante archivos de identificación.
- Permite cambiar rutas y puertos sin editar el script.
- Comprueba runtimes y puertos antes de iniciar.
- Ejecuta cada aplicación en una terminal independiente.
- Abre el navegador cuando el puerto local responde.
- Mantiene las aplicaciones web en loopback (127.0.0.1).
- Usa los entornos virtuales existentes; no crea ni instala dependencias.
- Aplica las migraciones Django pendientes de los proyectos seleccionados.
- Inicia los PostgreSQL locales de DocOps y VisionLine si están configurados.
- Para DecisionOps comprueba las herramientas PostgreSQL 18.7+ y, si el servicio estándar `postgresql-x64-18` está detenido, intenta iniciarlo antes de pedir la contraseña.
- Solicita confirmación antes de inicializar un clúster local que todavía no existe.
- VisionLine genera fixtures y un artefacto sintético solo cuando no existen; no sobrescribe un conjunto parcial.
- DecisionOps solicita la contraseña con entrada oculta y comprueba la versión de PostgreSQL antes de iniciar.

Los datos, credenciales generadas y archivos privados permanecen en los directorios locales ignorados de cada producto. El lanzador no los imprime ni los copia a PortfolioLab.

## Primera ejecución

### InventoryOps

Si no existe una base, abre la aplicación y completa la configuración inicial para crear el administrador. La base predeterminada permanece en el directorio local ignorado del proyecto.

### AutoPack

El lanzador abre el laboratorio Diagnóstico con el controlador simulado. No activa cámara, ESP32, OPC UA, MQTT ni hardware real.

### DocOps QA

La primera ejecución puede pedir confirmación para inicializar el clúster de PostgreSQL dentro de .runtime. El script oficial crea la base y los secretos locales. Después aplica las migraciones. Si la base todavía no tiene cuentas, el navegador se abre directamente en `/register/` para crear el primer operador y, opcionalmente, cargar órdenes sintéticas de demostración. En siguientes arranques se muestra el inicio de sesión; desde ahí también se puede crear otra cuenta local. Las cuentas creadas desde el navegador son operadores normales, no administradores ni revisores.

Si Tesseract no está instalado o no se encuentra, la aplicación puede abrir, pero el OCR de documentos escaneados no estará disponible.

### VisionLine

La primera ejecución puede pedir confirmación para inicializar su clúster PostgreSQL separado dentro de .pgdata. Después aplica las migraciones y genera datos y modelo sintéticos solo cuando todavía no existen.

### DecisionOps

El lanzador usa PostgreSQL en 127.0.0.1:5432 por defecto. Antes de pedir credenciales comprueba que `postgres.exe` sea PostgreSQL 18.7 o posterior de la serie 18. Si el puerto no responde y existe el servicio estándar `postgresql-x64-18`, intenta iniciarlo; si no puede, muestra el bloqueo. Después, `check_local_database` valida la versión real del servidor, la conexión y el loopback. PostgreSQL 18.6 no es compatible: hay que actualizar el parche con respaldo y procedimiento oficial antes de abrir DecisionOps. PortfolioLab no instala PostgreSQL, no actualiza binarios ni modifica el clúster. La contraseña se solicita de forma oculta y no se almacena. Si no existe un superusuario, ofrece ejecutar el asistente de Django.

## Cambiar carpetas o puertos

Copia scripts/launcher-settings.example.json como local/launcher-settings.json y edita ese archivo local. El directorio local/ está excluido de Git.

Las rutas en projectRoots son relativas a la carpeta padre de PortfolioLab o absolutas. Los valores predeterminados ya detectan los nombres de carpeta indicados al inicio.

Si necesitas conservar otra versión global de Node.js, puedes usar un binario ZIP portable solo para InventoryOps. Define `runtimePaths.node` en el archivo local y excluido de Git `local/launcher-settings.json`. La ruta puede ser absoluta o relativa a PortfolioLab; por ejemplo:

```json
{
  "runtimePaths": {
    "node": "../.runtimes/node-v24.23.0-win-x64/node.exe"
  }
}
```

El lanzador valida que ese ejecutable sea Node.js 24.22.3 o posterior dentro de la rama 24. Si no defines esta opción, utiliza el `node.exe` disponible en PATH. Esto no cambia PATH ni reemplaza otras instalaciones.

Los puertos de aplicación son independientes para evitar que DecisionOps, DocOps y VisionLine compitan por el 8000. Los puertos PostgreSQL también están separados: DecisionOps 5432, DocOps 56438 y VisionLine 56387. Cambia los puertos solo si el servicio correspondiente usa los mismos valores.

## Detener servicios

- Presiona Ctrl+C en la terminal de cada aplicación.
- Detener la aplicación web no detiene PostgreSQL; los clústeres se dejan activos para conservar datos y facilitar el siguiente arranque.
- DocOps: desde su carpeta, usa pg_ctl de PostgreSQL con el directorio .runtime/postgres y la opción de parada rápida.
- VisionLine: desde su carpeta, ejecuta .\scripts\local-db.ps1 Stop.
- DecisionOps utiliza el servicio PostgreSQL local existente; el lanzador no lo detiene.

## Seguridad y límites

El lanzador no ejecuta npm install, pip install, restauraciones, reseteos, operaciones Git, cambios de ACL ni apertura de servicios a la red. Las migraciones normales de Django se ejecutan para poner al día el esquema de cada aplicación. Revisa las migraciones nuevas como parte del mantenimiento del producto.

Si un entorno virtual, runtime, base local o puerto no está listo, el lanzador muestra el bloqueo en la terminal de esa aplicación. Resuélvelo siguiendo el README del repositorio; no desactives controles de seguridad para forzar el arranque.
