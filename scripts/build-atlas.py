"""Generador de Atlas de arquitectura local para PortfolioLab.

Uso con Python 3.11+ (solo biblioteca estándar).
Realiza análisis estático sin importar ni ejecutar el código fuente y sin exponer
literales, comentarios, docstrings, secretos ni rutas absolutas del sistema.
"""
from __future__ import annotations

import argparse
import ast
from collections import Counter, defaultdict
import json
import ntpath
import os
from pathlib import Path, PureWindowsPath
import re
import stat
import sys
import tomllib

LIMIT = 512 * 1024
MAX_FILES_PER_PROJECT = 80
MAX_TOTAL_FILES = 360
MAX_NODES = 12000
MAX_EDGES = 50000

DEFINITIONS = (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)

BLOCKED_DIRS = set("""
env venv node_modules vendor third_party site-packages dist build __pycache__
cache caches logs log data datos reports reportes backups backup respaldos
secrets secretos private privado sessions tests_fixtures migrations staticfiles
artifacts htmlcov fixtures coverage registros modelos firmware launcher docs demo local
""".split())

SKIP_TEST_DIRS = {"tests", "test", "__tests__", "spec"}

PRIVATE_NAME = re.compile(
    r"(^|[._ -])(credentials?|credenciales|secrets?|secretos|passwords?|passwd|"
    r"tokens?|cookies?|sessions?|sesiones|production|produccion|backups?|respaldos?)([._ -]|$)",
    re.I,
)

SECRET_CONTENT = re.compile(
    r"-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:AKIA|ASIA)[A-Z0-9]{16}|"
    r"\bgh[pousr]_[A-Za-z0-9_]{20,}|\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}|"
    r"\b[a-z][a-z0-9+.-]*://[^\s/'\x22:@]+:[^\s/'\x22@]+@|"
    r"\b\w*(?:password|passwd|contrase(?:ñ|n)a|api_?key|secret_key|access_token)\w*"
    r"['\x22]?\s*(?:=\s*|:\s*(?:str\s*=\s*)?)['\x22][^'\x22\r\n]{6,}",
    re.I,
)

MODULE_RE = re.compile(r"[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*", re.ASCII)
DEP_RE = re.compile(r"([A-Za-z0-9][A-Za-z0-9_.-]{0,79})\s*([<>=!~][0-9A-Za-z<>=!~.*,+ -]{0,69})?")

NODE_BUILTINS = {
    "assert", "async_hooks", "buffer", "child_process", "cluster", "console",
    "constants", "crypto", "dgram", "diagnostics_channel", "dns", "domain",
    "events", "fs", "http", "http2", "https", "inspector", "module", "net",
    "os", "path", "perf_hooks", "process", "punycode", "querystring", "readline",
    "repl", "sqlite", "stream", "string_decoder", "test", "timers", "tls",
    "trace_events", "tty", "url", "util", "v8", "vm", "wasi", "worker_threads", "zlib",
}

STEPS = {
    "If": "Condición", "For": "Iteración", "AsyncFor": "Iteración asíncrona",
    "While": "Bucle condicional", "Match": "Selección por casos", "Try": "Bloque protegido",
    "TryStar": "Bloque protegido con grupos", "With": "Gestión de contexto",
    "AsyncWith": "Contexto asíncrono", "Return": "Retorno", "Raise": "Excepción explícita",
    "Assert": "Aserción", "Assign": "Asignación", "AnnAssign": "Asignación anotada",
    "AugAssign": "Actualización", "Expr": "Expresión", "Import": "Importación",
    "ImportFrom": "Importación desde módulo", "Break": "Salida del bucle",
    "Continue": "Siguiente iteración", "Delete": "Eliminación de referencia",
    "Pass": "Sin operación", "Global": "Declaración global", "Nonlocal": "Declaración no local",
    "Switch": "Selección por casos", "Catch": "Manejo de excepción", "Throw": "Excepción explícita",
}

EXPR = {
    "Compare": "comparación", "BoolOp": "operación lógica", "BinOp": "operación binaria",
    "UnaryOp": "operación unaria", "Call": "llamada", "Name": "referencia",
    "Attribute": "atributo", "Subscript": "acceso por índice", "Constant": "literal omitido",
    "ListComp": "comprensión de lista", "DictComp": "comprensión de diccionario",
    "SetComp": "comprensión de conjunto", "GeneratorExp": "expresión generadora",
    "Await": "espera asíncrona", "Yield": "producción de valor", "YieldFrom": "delegación de generador",
    "Tuple": "tupla", "List": "lista", "Dict": "diccionario", "Set": "conjunto",
}

HINTS = {
    "Raise": "Excepción explícita", "Try": "Manejo de excepciones",
    "TryStar": "Manejo de grupos de excepciones", "Await": "Espera asíncrona",
    "Yield": "Generador", "YieldFrom": "Generador delegado", "Match": "Selección por patrones",
}

LAYERS = {
    "entry": "Entrada, API e Interfaz",
    "domain": "Dominio y Lógica Central",
    "data": "Persistencia y Datos",
    "infra": "Configuración e Infraestructura",
}

LAYER_RESPONSIBILITIES = {
    "entry": "Punto de entrada, enrutamiento HTTP/CLI, vistas o interfaz de usuario.",
    "domain": "Reglas de negocio, algoritmos centrales, simulación o validación.",
    "data": "Modelos de datos, persistencia relacional, auditoría, exportación o respaldos.",
    "infra": "Configuración de entorno, despliegue, seguridad, internacionalización o soporte operativo.",
}

PUBLIC_ECOSYSTEM_META = [
    {
        "id": "documentos",
        "folder": "Docops-qa",
        "slug": "docops-qa",
        "name": "DocOps QA",
        "description": "Plataforma local-first de inteligencia documental de compras (OCR PDFium/Tesseract, conciliación 2/3 vías, CFDI 4.0, SoD y conectores ERP).",
        "technology": "Python 3.12–3.15, Django 6.1, PostgreSQL 18, Tesseract OCR, pypdfium2, Waitress, WhiteNoise, Docker.",
        "runtime": "Python 3.12–3.15 / Docker / Windows x64 portable.",
        "repoUrl": "https://github.com/alexanderlopezz26/docops-qa",
        "docsUrl": "https://github.com/alexanderlopezz26/docops-qa/blob/main/ARCHITECTURE.md",
        "productPage": "products/docops-qa.html",
        "databases": ["PostgreSQL 18 (producción/locks)", "SQLite (pruebas)"],
        "apis": ["/api/v1/documents/", "/reconciliation/", "/exceptions/", "/vendors/", "/integrations/", "/analytics/", "/documents/exports/xlsx/"],
        "protocols": ["HTTP/REST + CSRF", "Webhook HMAC-SHA256", "SAT CFDI 4.0 XML (XXE-safe)", "OOXML Excel (.xlsx)", "ERPNext / Odoo REST"],
        "tools": ["Django 6.1", "Tesseract OCR", "pypdfium2", "Waitress", "WhiteNoise", "Docker", "pytest", "Ruff", "Bandit SAST"],
        "sharedTechnologies": ["Python", "Django", "PostgreSQL 18", "SQLite", "Vanilla JS + CSP", "ES/EN i18n", "Windows x64 Portable", "Docker", "HMAC-SHA256", "GitHub Actions CI", "Bandit SAST"],
    },
    {
        "id": "decisiones",
        "folder": "Decisionops",
        "slug": "decisionops",
        "name": "DecisionOps",
        "description": "Plataforma de planificación operativa multi-recurso, optimización (DP, Branch-and-Bound, CP-SAT opcional), escenario What-If y calibración cronológica.",
        "technology": "Python 3.13–3.15, Django, PostgreSQL 18 / SQLite, Programación Dinámica, Branch-and-Bound, Monte Carlo, Docker.",
        "runtime": "Python 3.13–3.15 / Docker / Windows x64 portable.",
        "repoUrl": "https://github.com/alexanderlopezz26/decisionops",
        "docsUrl": "https://github.com/alexanderlopezz26/decisionops/blob/main/ARCHITECTURE.md",
        "productPage": "products/decisionops.html",
        "databases": ["PostgreSQL 18.7+ (transacciones y auditoría)", "SQLite (offline/test)"],
        "apis": ["/api/v1/cases/", "/api/v1/imports/", "/api/v1/simulations/", "/api/v1/resource-plan/", "/api/v1/scenario-lab/", "/api/v1/calibration/", "/api/v1/connectors/{id}/webhook/"],
        "protocols": ["HTTP/REST + CSRF", "Webhook HMAC-SHA256", "CSV / Excel (.xlsx)", "ServiceNow / Jira REST"],
        "tools": ["Django", "Waitress", "OR-Tools CP-SAT (opcional)", "Docker", "pytest", "Ruff", "Bandit SAST"],
        "sharedTechnologies": ["Python", "Django", "PostgreSQL 18", "SQLite", "Vanilla JS + CSP", "ES/EN i18n", "Windows x64 Portable", "Docker", "HMAC-SHA256", "GitHub Actions CI", "Bandit SAST"],
    },
    {
        "id": "inventario",
        "folder": "InventoryOps",
        "slug": "inventoryops",
        "name": "InventoryOps",
        "description": "Gestión operativa de inventarios, almacén físico, trazabilidad FEFO/lotes/series, pronóstico Croston-SBA y compras multi-restricción con cero dependencias npm.",
        "technology": "Node.js 24 LTS (ESM puro, 0 deps npm), node:sqlite WAL, SVG nativo, Gzip dinámico, Docker.",
        "runtime": "Node.js 24 LTS / Docker / Windows x64 portable.",
        "repoUrl": "https://github.com/alexanderlopezz26/InventoryOps",
        "docsUrl": "https://github.com/alexanderlopezz26/InventoryOps/blob/main/ARCHITECTURE.md",
        "productPage": "products/inventoryops.html",
        "databases": ["SQLite WAL v2 (node:sqlite nativo)", "Libro mayor inmutable + stock_current"],
        "apis": ["/api/v1/lookup", "/api/v1/parse-barcode", "/api/v1/products", "/api/v1/stock", "/api/v1/lots", "/api/v1/expiring", "/api/v1/movements", "/api/v1/orders", "/api/v1/suppliers"],
        "protocols": ["HTTP/REST JSON", "GTIN / GS1-128 HID", "CSV / SpreadsheetML (.xls)", "Odoo / ERPNext / POS Adapters"],
        "tools": ["Node.js 24 LTS", "node:sqlite", "node:test", "WebView2 Launcher", "Docker"],
        "sharedTechnologies": ["Node.js 24", "SQLite", "Vanilla JS + CSP", "ES/EN i18n", "Windows x64 Portable", "Docker", "GitHub Actions CI"],
    },
    {
        "id": "empaque",
        "folder": "AutoPack v1",
        "slug": "autopack",
        "name": "AutoPack",
        "description": "Plataforma industrial de simulación, Virtual Commissioning (13 escenarios), PackML, Gemelo Digital 3D, OEE real, HMI web e integración OPC UA / MQTT / ESP32.",
        "technology": "Python 3.14, HTML5/Canvas2D 3D/JS modular, OpenCV, TensorFlow CPU, SQLite, PostgreSQL 18, OPC UA, MQTT TLS.",
        "runtime": "Python 3.14 / Docker / Windows x64 portable.",
        "repoUrl": "https://github.com/alexanderlopezz26/autopack",
        "docsUrl": "https://github.com/alexanderlopezz26/autopack/blob/main/ARCHITECTURE.md",
        "productPage": "products/autopack.html",
        "databases": ["SQLite (diagnóstico local)", "PostgreSQL 18 (calidad y no conformidades opcional)"],
        "apis": ["/api/estado", "/api/simular", "/api/commissioning", "/api/oee", "/api/maintenance", "/api/visionline", "/architecture"],
        "protocols": ["HTTP/REST HMI", "ISA-TR88 / PackML", "OPC UA (Read-Only Mirror)", "MQTT TLS (ESP32 Bench)", "Cloudflare Quick Tunnel + PIN"],
        "tools": ["Python 3.14", "OpenCV", "TensorFlow CPU (Keras H5)", "Canvas2D 3D", ".NET 10 Tray Launcher", "pytest", "Ruff", "Bandit SAST"],
        "sharedTechnologies": ["Python", "PostgreSQL 18", "SQLite", "Vanilla JS + CSP", "ES/EN i18n", "Windows x64 Portable", "Docker", "OPC UA", "MQTT TLS", "GitHub Actions CI", "Bandit SAST"],
    },
    {
        "id": "vision",
        "folder": "Visionline-edge-qa",
        "slug": "visionline-edge-qa",
        "name": "VisionLine Edge QA",
        "description": "Estación industrial de inspección visual AOI en CPU (v1/v2), gestión de planta y recetas ROI, Dataset Studio, gobernanza de modelos y protocolos OPC 40100-1 / MQTT.",
        "technology": "Python 3.14–3.15, Django, NumPy, Pillow, PostgreSQL 18 / SQLite, Waitress, WhiteNoise, Docker.",
        "runtime": "Python 3.14–3.15 / Docker / Windows x64 portable.",
        "repoUrl": "https://github.com/alexanderlopezz26/Visionline-edge",
        "docsUrl": "https://github.com/alexanderlopezz26/Visionline-edge/blob/main/ARCHITECTURE.md",
        "productPage": "products/visionline-edge-qa.html",
        "databases": ["PostgreSQL 18 (inspecciones, datasets y auditoría)", "SQLite (zero-config local)"],
        "apis": ["/api/v1/inspections/", "/api/v1/station/status/", "/api/v1/plant/profiles/", "/api/v1/plant/recipes/", "/api/v1/datasets/", "/api/v1/industrial/status/", "/api/v1/operations/summary/"],
        "protocols": ["HTTP/REST + CSRF", "OPC 40100-1 (Machine Vision)", "MQTT con cola offline", "UVC / RTSP / GigE GenICam Adapters (dry-run/sim)"],
        "tools": ["Django", "NumPy", "Pillow", "Waitress", "Playwright E2E", "Docker", "pytest", "Ruff", "Bandit SAST"],
        "sharedTechnologies": ["Python", "Django", "PostgreSQL 18", "SQLite", "Vanilla JS + CSP", "ES/EN i18n", "Windows x64 Portable", "Docker", "OPC UA", "MQTT TLS", "GitHub Actions CI", "Bandit SAST"],
    },
    {
        "id": "portfoliolab",
        "folder": "PortfolioLab",
        "slug": "portfoliolab",
        "name": "PortfolioLab",
        "description": "Hub estático offline de ingeniería, catálogo verificable, Project Health Center, Releases verificables, Atlas de Arquitectura AST/ESM, Academia y lanzador Windows.",
        "technology": "HTML5, CSS3 semántico, Vanilla JavaScript (0 deps), Python 3 AST, Node.js 24 scripts, PowerShell 7.",
        "runtime": "Navegador moderno 100% offline / GitHub Pages / Windows x64 portable.",
        "repoUrl": "https://github.com/alexanderlopezz26/portfolio-lab",
        "docsUrl": "https://github.com/alexanderlopezz26/portfolio-lab/blob/main/ARCHITECTURE.md",
        "productPage": "products/portfoliolab.html",
        "databases": ["Manifiestos estáticos JSON/JS", "localStorage (progreso de Academia con respaldo JSON)"],
        "apis": ["Static JS/JSON Manifests (connect-src 'none')", "GitHub Actions Scheduled Collector"],
        "protocols": ["file:// Offline First", "HTTPS + CSP estricta (GitHub Pages / Cloudflare _headers)", "GitHub REST API (solo en CI)"],
        "tools": ["Node.js 24 LTS", "Python 3.11+ AST", "PowerShell 7 Launcher", "Edge/Playwright Smoke", "GitHub Actions"],
        "sharedTechnologies": ["Python", "Node.js 24", "Vanilla JS + CSP", "ES/EN i18n", "Windows x64 Portable", "GitHub Actions CI"],
    },
]

MODULE_RESPONSIBILITIES = {
    "documents/reconciliation.py": "Conciliación 2 y 3 vías (OC, GRN y Factura) con tolerancias jerárquicas.",
    "documents/calibration.py": "Calibración empírica de confianza por campo y políticas de riesgo.",
    "documents/fiscal_mx.py": "Validador aislado SAT CFDI 4.0 XML con protección XXE y catálogos.",
    "documents/extraction.py": "Extracción espacial PDFium + OCR Tesseract acotado en subproceso.",
    "documents/job_queue.py": "Cola persistente de procesamiento por lotes con recuperación de fallos.",
    "documents/views.py": "Controladores web y API REST /api/v1/ con concurrencia optimista.",
    "documents/services.py": "Orquestación de casos de uso documentales, excepciones y SoD.",
    "operations/resource_planner.py": "Planificador determinista multi-recurso con restricciones duras y blandas.",
    "operations/day_planning.py": "Programación dinámica 0/1 en un pase y análisis de sensibilidad.",
    "operations/multi_window.py": "Replanificación multi-ventana exacta Branch-and-Bound.",
    "operations/scenario_lab.py": "Laboratorio de escenarios What-If y pruebas de estrés estocásticas.",
    "operations/calibration.py": "Backtesting walk-forward cronológico sin fuga temporal.",
    "operations/analytics.py": "Evaluación de políticas FIFO, Weighted y SLA-Aware.",
    "app.mjs": "Servidor HTTP local Node.js 24, autenticación scrypt, CSRF y API /api/v1/.",
    "inventory.mjs": "Libro mayor inmutable en SQLite WAL y mutaciones atómicas.",
    "traceability.mjs": "Gestión de lotes, números de serie y asignación automática FEFO/FIFO.",
    "forecasting.mjs": "Evaluación cronológica de demanda (Naive, MA28, Croston-SBA, SES).",
    "optimization.mjs": "Optimizador de compras multi-restricción y bandeja de aprobaciones.",
    "simulator.mjs": "Simulador discreto diario de políticas de inventario.",
    "integrations.mjs": "Conectores desacoplados CSV, Excel XML, REST, Odoo, ERPNext y POS.",
    "servidor_hmi.py": "Servidor HTTP de la consola HMI/SCADA y endpoints de control.",
    "autopack/controlador.py": "Máquina de estados finitos (16+6 estados) y enclavamientos de celda.",
    "autopack/commissioning.py": "Suite determinista de 13 escenarios de Virtual Commissioning.",
    "autopack/packml.py": "Mapeo estándar ISA-TR88.00.02 / PackML y diagnóstico de transiciones.",
    "autopack/production_oee.py": "Cálculo real de Disponibilidad, Rendimiento, Calidad y OEE.",
    "autopack/visionline_bridge.py": "Contrato desacoplado de 8 pasos entre AutoPack y VisionLine Edge.",
    "hmi/digital-twin-3d.js": "Gemelo Digital 3D en Canvas2D y mapa GPIO ESP32 sincronizado.",
    "visionline/vision.py": "Detector de anomalías en CPU (v1/v2 float32) con máscaras ROI.",
    "visionline/station.py": "Orquestador de estación AOI, replays y trazabilidad de inspecciones.",
    "visionline/plant_ops.py": "Jerarquía de planta, cámaras, recetas y puesta en marcha.",
    "visionline/dataset_studio.py": "Versionado de datasets, deduplicación SHA-256/dHash y exportaciones.",
    "visionline/industrial_io.py": "Integración OPC 40100-1 (Machine Vision) y MQTT con cola offline.",
    "app.js": "Controlador principal del catálogo offline, filtros y fichas de PortfolioLab.",
    "atlas.js": "Motor interactivo SVG de capas, relaciones, flujo, secuencia y ecosistema.",
    "academy.js": "Interfaz interactiva de rutas educativas, ejercicios y respaldo JSON.",
    "scripts/build-atlas.py": "Analizador estático AST/ESM que genera el Atlas sin exponer código fuente.",
}


class InputError(Exception):
    """Error operativo sin exponer datos sensibles de las entradas."""


def is_reserved(name: str) -> bool:
    if hasattr(ntpath, "isreserved"):
        return ntpath.isreserved(name)
    return PureWindowsPath(name).is_reserved()


def safe_path(path: Path, expect_dir: bool = False) -> Path | None:
    reparse = getattr(stat, "FILE_ATTRIBUTE_REPARSE_POINT", 0x400)
    try:
        info = path.lstat()
    except OSError:
        return None
    if stat.S_ISLNK(info.st_mode) or (getattr(info, "st_file_attributes", 0) & reparse):
        return None
    if expect_dir:
        return path.resolve(strict=True) if stat.S_ISDIR(info.st_mode) else None
    if not stat.S_ISREG(info.st_mode) or info.st_size > LIMIT:
        return None
    return path.resolve(strict=True)


def contains(parent: Path, child: Path) -> bool:
    return child == parent or parent in child.parents


def read_text(path: Path) -> str:
    with path.open("rb") as handle:
        raw = handle.read(LIMIT + 1)
    if len(raw) > LIMIT or b"\0" in raw:
        raise InputError("Archivo demasiado grande o binario.")
    source = raw.decode("utf-8-sig")
    if any(ord(char) < 32 and char not in "\n\r\t\f" for char in source):
        raise InputError("Archivo con caracteres de control.")
    return source


def classify_layer(rel_path: str) -> str:
    lower = rel_path.lower()
    name = lower.rsplit("/", 1)[-1]
    stem = name.rsplit(".", 1)[0]
    parts = lower.split("/")

    if (
        stem in {"main", "manage", "app", "index", "views", "urls", "ui", "cli", "demo", "board", "servidor_hmi"}
        or stem.endswith("_server")
        or "hmi" in parts
        or "static" in parts
        or "commands" in parts
        or "client" in stem
    ):
        return "entry"

    if (
        stem in {"models", "backup", "reports", "dataset", "db_profiles", "storage", "repository", "persistence", "export"}
        or "model" in stem
        or "backup" in stem
        or "report" in stem
        or "db" in stem
    ):
        return "data"

    if (
        "config" in parts
        or stem in {"settings", "apps", "i18n", "theme", "deployment", "runtime_paths", "cloudflare_tunnel", "wsgi", "asgi", "admin"}
        or "settings" in stem
        or "config" in stem
    ):
        return "infra"

    return "domain"


def dotted(node: ast.AST | None) -> str:
    if isinstance(node, ast.Name):
        return node.id
    if isinstance(node, ast.Attribute):
        base = dotted(node.value)
        return f"{base}.{node.attr}" if base else ""
    return ""


def annotation(node: ast.AST | None, budget: int = 4) -> str:
    if node is None:
        return ""
    if not budget:
        return "…"
    name = dotted(node)
    if name:
        return name
    if isinstance(node, ast.Subscript):
        return f"{annotation(node.value, budget - 1)}[{annotation(node.slice, budget - 1)}]"
    if isinstance(node, ast.Tuple):
        return ", ".join(annotation(item, budget - 1) for item in node.elts[:5])
    if isinstance(node, ast.BinOp) and isinstance(node.op, ast.BitOr):
        return f"{annotation(node.left, budget - 1)} | {annotation(node.right, budget - 1)}"
    return "tipo compuesto"


def parameters(node: ast.FunctionDef | ast.AsyncFunctionDef) -> list[dict]:
    args = node.args
    positional = args.posonlyargs + args.args
    defaults = {arg.arg for arg in positional[len(positional) - len(args.defaults):]}
    defaults.update(arg.arg for arg, value in zip(args.kwonlyargs, args.kw_defaults) if value is not None)
    groups = [
        (args.posonlyargs, "solo por posición"),
        (args.args, "posicional o nominal"),
        ([args.vararg] if args.vararg else [], "posicional variable"),
        (args.kwonlyargs, "solo nominal"),
        ([args.kwarg] if args.kwarg else [], "nominal variable"),
    ]
    return [
        {"name": arg.arg, "kind": kind, "type": annotation(arg.annotation), "default": arg.arg in defaults}
        for group, kind in groups
        for arg in group
    ]


def py_module_name(rel_path: str) -> str:
    parts = rel_path[:-3].split("/")
    if parts[-1] == "__init__":
        parts.pop()
    candidate = ".".join(filter(None, parts))
    return candidate if MODULE_RE.fullmatch(candidate) else ""


def js_module_name(rel_path: str) -> str:
    stem = re.sub(r"\.(?:mjs|cjs|js)$", "", rel_path, flags=re.I)
    return stem.replace("/", ".")


def parse_pyproject_deps(source: str) -> list[dict]:
    try:
        meta = tomllib.loads(source).get("project", {})
    except Exception:
        return []
    dependencies = meta.get("dependencies", []) if isinstance(meta, dict) else []
    if not isinstance(dependencies, list):
        return []
    result = []
    for item in dependencies:
        match = DEP_RE.fullmatch(item.strip()) if isinstance(item, str) else None
        if match:
            result.append({"name": match[1], "version": match[2] or ""})
    return result


def parse_requirements_deps(source: str) -> list[dict]:
    result = []
    for raw_line in source.splitlines():
        line = raw_line.split("#", 1)[0].strip()
        if not line or line.startswith(("-", "--")):
            continue
        line = line.split(";", 1)[0].strip()
        line = re.sub(r"\[[^\]]+\]", "", line)
        match = DEP_RE.match(line)
        if match:
            result.append({"name": match[1], "version": (match[2] or "").strip()})
    return result


def parse_package_json_deps(source: str) -> list[dict]:
    try:
        doc = json.loads(source)
    except Exception:
        return []
    if not isinstance(doc, dict):
        return []
    result = []
    for section in ("dependencies", "devDependencies"):
        deps = doc.get(section)
        if isinstance(deps, dict):
            for name, ver in sorted(deps.items()):
                if isinstance(name, str) and isinstance(ver, str) and len(name) <= 80:
                    result.append({"name": name, "version": ver[:40]})
    return result


def strip_js_comments_and_strings(source: str) -> tuple[str, list[tuple[int, str]]]:
    """Elimina comentarios y literales de JS/ESM para no exponer texto ni falsos símbolos.

    Conserva las rutas de módulos en sentencias `import ... from '...'` o `require('...')`
    en una lista separada solo si coinciden con un patrón seguro de especificador de módulo.
    """
    imports_found: list[tuple[int, str]] = []
    spec_re = re.compile(
        r"""(?:import\s+(?:[\s\S]*?\s+from\s+)?|export\s+[\s\S]*?\s+from\s+|require\s*\()\s*['"]([^'"\r\n]{1,120})['"]"""
    )
    for match in spec_re.finditer(source):
        spec = match.group(1)
        if re.fullmatch(r"[A-Za-z0-9_@./:-]+", spec) and not PRIVATE_NAME.search(spec):
            lineno = source.count("\n", 0, match.start()) + 1
            imports_found.append((lineno, spec))

    out: list[str] = []
    i, n = 0, len(source)
    while i < n:
        ch = source[i]
        nxt = source[i + 1] if i + 1 < n else ""
        if ch == "/" and nxt == "/":
            i += 2
            while i < n and source[i] != "\n":
                i += 1
            continue
        if ch == "/" and nxt == "*":
            i += 2
            while i + 1 < n and not (source[i] == "*" and source[i + 1] == "/"):
                if source[i] == "\n":
                    out.append("\n")
                i += 1
            i += 2
            continue
        if ch in ("'", '"', "`"):
            quote = ch
            out.append(" ")
            i += 1
            while i < n:
                c = source[i]
                if c == "\\":
                    i += 2
                    continue
                if c == "\n":
                    out.append("\n")
                if c == quote:
                    i += 1
                    break
                i += 1
            continue
        out.append(ch)
        i += 1
    return "".join(out), imports_found


class Atlas:
    def __init__(self, compact: bool = False):
        self.compact = compact
        self.nodes: dict[str, dict] = {}
        self.edges: list[dict] = []
        self.systems: list[dict] = []
        self.modules: dict[tuple[str, str], list[str]] = defaultdict(list)
        self.js_files: dict[tuple[str, str], str] = {}
        self.bindings: dict[str, dict[str, list[dict]]] = defaultdict(lambda: defaultdict(list))
        self.actions: dict[str, list[dict]] = defaultdict(list)
        self.libraries: dict[tuple[str, str], str] = {}
        self.edge_keys: set[tuple] = set()

    def add(self, kind: str, name: str, system: str, parent: str | None = None, **data) -> str:
        if len(self.nodes) >= MAX_NODES:
            raise InputError("El alcance supera el límite de nodos.")
        key = f"n{len(self.nodes) + 1}"
        self.nodes[key] = dict(id=key, kind=kind, name=name, system=system, parent=parent, **data)
        if parent:
            self.edge(parent, key, "contains")
        return key

    def edge(self, origin: str, target: str, kind: str, line: int = 0, api: str = "") -> None:
        if origin == target:
            return
        signature = (origin, target, kind, line, api)
        if signature in self.edge_keys:
            return
        if len(self.edges) >= MAX_EDGES:
            return
        self.edge_keys.add(signature)
        self.edges.append(dict(origin=origin, target=target, kind=kind, line=line, api=api))

    def get_or_add_library(self, system: str, name: str, category: str, ecosystem: str) -> str:
        bucket = (system, name)
        if bucket not in self.libraries:
            parent = next(item["node"] for item in self.systems if item["id"] == system)
            self.libraries[bucket] = self.add(
                "library", name, system, parent, category=category, ecosystem=ecosystem
            )
        return self.libraries[bucket]

    def discover_files(self, root: Path) -> tuple[list[str], list[str], dict[str, int]]:
        """Descubre archivos de código y manifiestos respetando las exclusiones de privacidad."""
        code_files: list[str] = []
        manifests: list[str] = []
        omitted: Counter[str] = Counter()

        def walk(current: Path, rel_prefix: str, depth: int) -> None:
            if depth > 6 or len(code_files) >= MAX_FILES_PER_PROJECT:
                return
            try:
                entries = sorted(current.iterdir(), key=lambda p: p.name.casefold())
            except OSError:
                return
            for entry in entries:
                name = entry.name
                if name.startswith(".") or is_reserved(name):
                    omitted["oculto o reservado"] += 1
                    continue
                lower = name.casefold()
                rel = f"{rel_prefix}/{name}" if rel_prefix else name
                if entry.is_symlink():
                    omitted["enlace omitido"] += 1
                    continue
                reparse = getattr(stat, "FILE_ATTRIBUTE_REPARSE_POINT", 0x400)
                try:
                    info = entry.lstat()
                except OSError:
                    continue
                if getattr(info, "st_file_attributes", 0) & reparse:
                    omitted["enlace omitido"] += 1
                    continue
                if stat.S_ISDIR(info.st_mode):
                    if lower in BLOCKED_DIRS or lower in SKIP_TEST_DIRS or PRIVATE_NAME.search(name):
                        omitted["carpeta excluida"] += 1
                        continue
                    walk(entry, rel, depth + 1)
                elif stat.S_ISREG(info.st_mode):
                    if PRIVATE_NAME.search(name):
                        omitted["nombre excluido"] += 1
                        continue
                    if lower in {"pyproject.toml", "package.json"} or re.fullmatch(
                        r"requirements(?:-[a-z0-9_-]+)?\.txt", lower
                    ):
                        if depth == 0:
                            manifests.append(rel)
                        continue
                    suffix = entry.suffix.lower()
                    if suffix in {".py", ".mjs", ".js"}:
                        if lower.endswith((".test.mjs", ".test.js", ".spec.js", ".min.js")) or lower.startswith("test_"):
                            omitted["prueba o minificado"] += 1
                            continue
                        if info.st_size > LIMIT:
                            omitted["tamaño excedido"] += 1
                            continue
                        if len(code_files) < MAX_FILES_PER_PROJECT:
                            code_files.append(rel)

        walk(root, "", 0)
        return code_files, manifests, dict(omitted)

    def index_projects(self, projects: list[dict]) -> None:
        total_files = 0
        for scope in projects:
            system = scope["id"]
            label = scope["name"]
            key = self.add(
                "system",
                label,
                system,
                description=scope.get("description", ""),
                technology=scope.get("technology", ""),
                runtime=scope.get("runtime", ""),
            )
            report = dict(
                id=system,
                name=label,
                node=key,
                slug=scope.get("slug", system),
                productPage=scope.get("productPage", ""),
                repoUrl=scope.get("repoUrl", ""),
                docsUrl=scope.get("docsUrl", ""),
                description=scope.get("description", ""),
                technology=scope.get("technology", ""),
                runtime=scope.get("runtime", ""),
                databases=scope.get("databases", []),
                apis=scope.get("apis", []),
                protocols=scope.get("protocols", []),
                tools=scope.get("tools", []),
                sharedTechnologies=scope.get("sharedTechnologies", []),
                files=[],
                languages=Counter(),
                skipped={},
                omitted={},
                dependencies=[],
                manifests=0,
            )
            self.systems.append(report)

            root = scope["root"]
            code_files, manifest_files, omitted = self.discover_files(root)
            report["omitted"] = omitted

            seen_deps: set[tuple[str, str]] = set()
            for mrel in manifest_files:
                mpath = safe_path(root / mrel)
                if not mpath or not contains(root, mpath):
                    continue
                try:
                    msrc = read_text(mpath)
                except (OSError, ValueError, InputError):
                    continue
                if SECRET_CONTENT.search(msrc):
                    report["skipped"][f"m:{mrel.rsplit('/', 1)[-1]}"] = "posible contenido sensible"
                    continue
                lower = mrel.lower()
                deps = (
                    parse_pyproject_deps(msrc)
                    if lower.endswith(".toml")
                    else parse_package_json_deps(msrc)
                    if lower.endswith(".json")
                    else parse_requirements_deps(msrc)
                )
                for dep in deps:
                    pair = (dep["name"].lower(), dep["version"])
                    if pair not in seen_deps:
                        seen_deps.add(pair)
                        report["dependencies"].append(dep)
                report["manifests"] += 1

            folders: dict[str, str] = {}
            for ord_, rel in enumerate(code_files, 1):
                if total_files >= MAX_TOTAL_FILES:
                    report["omitted"]["límite global"] = report["omitted"].get("límite global", 0) + 1
                    break
                fpath = safe_path(root / rel)
                if not fpath or not contains(root, fpath):
                    report["skipped"][str(ord_)] = "ruta rechazada"
                    continue
                try:
                    source = read_text(fpath)
                except (OSError, ValueError, InputError):
                    report["skipped"][str(ord_)] = "lectura rechazada"
                    continue
                if SECRET_CONTENT.search(source):
                    report["skipped"][str(ord_)] = "posible contenido sensible"
                    continue

                ext = fpath.suffix.lower()
                is_py = ext == ".py"
                if is_py:
                    try:
                        tree = ast.parse(source, filename="<entrada autorizada>")
                    except (SyntaxError, RecursionError, ValueError):
                        report["skipped"][str(ord_)] = "sintaxis no admitida"
                        continue

                parent = key
                parts = rel.split("/")
                for depth, part in enumerate(parts[:-1], 1):
                    folder = "/".join(parts[:depth])
                    if folder not in folders:
                        folders[folder] = self.add("folder", part, system, parent, path=folder)
                    parent = folders[folder]

                layer = classify_layer(rel)
                lang = "Python" if is_py else "JavaScript"
                module = py_module_name(rel) if is_py else js_module_name(rel)
                responsibility = MODULE_RESPONSIBILITIES.get(rel, LAYER_RESPONSIBILITIES.get(layer, ""))
                file_id = self.add(
                    "file",
                    parts[-1],
                    system,
                    parent,
                    path=rel,
                    module=module,
                    language=lang,
                    layer=layer,
                    responsibility=responsibility,
                    line=1,
                    end=len(source.splitlines()),
                    entries=[],
                )
                report["files"].append(file_id)
                report["languages"][lang] += 1
                total_files += 1

                if is_py:
                    if module:
                        self.modules[(system, module)].append(file_id)
                    PythonWalker(self, file_id, module).body(tree.body)
                else:
                    self.js_files[(system, rel.lower())] = file_id
                    analyze_js_file(self, system, file_id, rel, source)

            report["languages"] = dict(report["languages"])

    def imported_py(self, origin: str, site: dict) -> tuple[str | None, str]:
        system = self.nodes[origin]["system"]
        module, member = site["module"], site["member"]
        fullname = ".".join(filter(None, (module, member)))
        candidates = self.modules.get((system, fullname), []) if member and not site["invalid"] else []
        targets = self.modules.get((system, module), []) if module else []
        if site["invalid"]:
            return None, ""
        if len(candidates) == 1:
            return candidates[0], ""
        if len(targets) == 1 and not candidates:
            pending = member if member else (
                module.split(".", 1)[-1] if "." in module and not site["alias"] else ""
            )
            if not member and pending:
                return targets[0], "@" + pending
            return targets[0], pending
        if candidates or targets or site["relative"] or not module:
            return None, ""
        head = module.split(".")[0]
        local = any(sid == system and (n == head or n.startswith(head + ".")) for sid, n in self.modules)
        if local:
            return None, ""
        category = "Estándar" if head in sys.stdlib_module_names else "Externa o no localizada"
        lib_id = self.get_or_add_library(system, head, category, "Python")
        tail = module.split(".")[1:]
        pending = ".".join([*tail, *([member] if member else [])])
        if not member and tail and not site["alias"]:
            pending = "@" + pending
        return lib_id, pending

    def imported_js(self, origin: str, site: dict) -> tuple[str | None, str]:
        system = self.nodes[origin]["system"]
        spec = site["spec"]
        if spec.startswith("node:"):
            head = spec[5:].split("/")[0]
            return self.get_or_add_library(system, f"node:{head}", "Estándar", "Node.js"), ""
        if spec.startswith("."):
            file_node = self.nodes[origin]
            base_dir = "/".join(file_node["path"].split("/")[:-1])
            combined = os.path.normpath(f"{base_dir}/{spec}" if base_dir else spec).replace("\\", "/")
            for candidate in (combined, f"{combined}.mjs", f"{combined}.js", f"{combined}/index.mjs", f"{combined}/index.js"):
                target = self.js_files.get((system, candidate.lower()))
                if target:
                    return target, ""
            return None, ""
        head = spec.split("/")[0]
        if head.startswith("@") and "/" in spec:
            head = "/".join(spec.split("/")[:2])
        category = "Estándar" if head in NODE_BUILTINS else "Externa o no localizada"
        return self.get_or_add_library(system, head, category, "JavaScript"), ""

    def lookup(self, origin: str, name: str, line: int) -> dict | None:
        cursor = origin
        while cursor:
            node = self.nodes[cursor]
            applicable = cursor == origin or node["kind"] != "class"
            entries = self.bindings[cursor].get(name, []) if applicable else []
            if applicable and "*" in self.bindings[cursor]:
                return None
            if entries:
                entry = entries[0]
                if len(entries) == 1 and not entry["conditional"] and entry["line"] <= line:
                    return entry
                return None
            if node["kind"] == "file":
                break
            cursor = node["parent"]
        return None

    def resolve(self, origin: str, name: str, line: int) -> tuple[str | None, str]:
        if not name:
            return None, ""
        head, *tail = name.split(".")
        node = self.nodes[origin]
        parent = self.nodes.get(node["parent"], {})
        if head in {"self", "cls", "this"} and tail and parent.get("kind") == "class":
            candidates = self.bindings[parent["id"]].get(tail[0], [])
            if len(tail) == 1 and len(candidates) == 1 and not candidates[0]["conditional"]:
                return candidates[0].get("target"), ""
            return None, ""
        entry = self.lookup(origin, head, line)
        if not entry or not entry.get("target"):
            return None, ""
        target = entry["target"]
        pending = entry.get("pending", "")
        if pending.startswith("@"):
            required = pending[1:].split(".")
            if tail[:len(required)] != required:
                return None, ""
            if self.nodes[target]["kind"] != "library":
                tail = tail[len(required):]
        elif pending:
            tail = pending.split(".") + tail
        if self.nodes[target]["kind"] == "library":
            return (target, ".".join(tail)) if tail else (None, "")
        for part in tail:
            candidates = self.bindings[target].get(part, [])
            if (
                len(candidates) != 1
                or candidates[0]["conditional"]
                or not candidates[0].get("target")
                or candidates[0].get("pending")
            ):
                return None, ""
            target = candidates[0]["target"]
        return target, ""

    def connect(self) -> None:
        for origin, sites in self.actions.items():
            for site in sites:
                if site["kind"] == "import":
                    if site.get("js"):
                        target, pending = self.imported_js(origin, site)
                    else:
                        target, pending = self.imported_py(origin, site)
                    site.update(target=target, pending=pending)
        for origin, sites in self.actions.items():
            for site in sites:
                kind, line, name = site["kind"], site["line"], site["name"]
                if kind == "import":
                    target, api = site.get("target"), name
                elif site.get("deferred"):
                    target, api = None, ""
                else:
                    target, api = self.resolve(origin, name, line)
                if target and (kind == "import" or self.nodes[target]["kind"] in {"function", "method", "class", "library"}):
                    self.edge(site.get("origin", origin), target, kind, line, api)
                else:
                    owner = self.nodes[site.get("origin", origin)]
                    if len(owner.setdefault("unresolved", [])) < 40:
                        owner["unresolved"].append(dict(kind=kind, line=line, name=name or "destino calculado"))
                    else:
                        owner["unresolvedOverflow"] = owner.get("unresolvedOverflow", 0) + 1

    def build_summaries(self) -> None:
        """Calcula métricas arquitectónicas y mapa de capas por proyecto."""
        in_deg: Counter[str] = Counter()
        out_deg: Counter[str] = Counter()
        for edge in self.edges:
            if edge["kind"] != "contains":
                out_deg[edge["origin"]] += 1
                in_deg[edge["target"]] += 1

        file_of = {}
        for nid, node in self.nodes.items():
            if node["kind"] == "file":
                file_of[nid] = nid
            elif node.get("file"):
                file_of[nid] = node["file"]

        for system in self.systems:
            sid = system["id"]
            sys_nodes = [n for n in self.nodes.values() if n["system"] == sid]
            files = [n for n in sys_nodes if n["kind"] == "file"]
            classes = [n for n in sys_nodes if n["kind"] == "class"]
            functions = [n for n in sys_nodes if n["kind"] == "function"]
            methods = [n for n in sys_nodes if n["kind"] == "method"]
            libs = [n for n in sys_nodes if n["kind"] == "library"]

            layers: dict[str, list[dict]] = {k: [] for k in LAYERS}
            for f in files:
                layer = f.get("layer", "domain")
                layers[layer].append(dict(
                    id=f["id"],
                    name=f["name"],
                    path=f["path"],
                    language=f.get("language", ""),
                    responsibility=f.get("responsibility", ""),
                ))

            layer_edges: Counter[tuple[str, str]] = Counter()
            for edge in self.edges:
                if edge["kind"] not in {"import", "call"}:
                    continue
                of = file_of.get(edge["origin"])
                tf = file_of.get(edge["target"])
                if not of or not tf or of == tf:
                    continue
                onode, tnode = self.nodes[of], self.nodes[tf]
                if onode["system"] != sid or tnode["system"] != sid:
                    continue
                ol, tl = onode.get("layer", "domain"), tnode.get("layer", "domain")
                if ol != tl:
                    layer_edges[(ol, tl)] += 1

            ranked_files = sorted(
                files,
                key=lambda f: (in_deg[f["id"]] + out_deg[f["id"]], f.get("end", 0)),
                reverse=True,
            )[:6]

            system["summary"] = {
                "stats": {
                    "files": len(files),
                    "classes": len(classes),
                    "functions": len(functions),
                    "methods": len(methods),
                    "libraries": len(libs),
                    "skipped": len(system["skipped"]),
                    "omitted": sum(system["omitted"].values()),
                },
                "layers": [
                    {
                        "id": lid,
                        "label": lname,
                        "count": len(layers[lid]),
                        "modules": layers[lid][:12],
                    }
                    for lid, lname in LAYERS.items()
                    if layers[lid]
                ],
                "layerFlows": [
                    {"from": src, "to": dst, "count": count}
                    for (src, dst), count in layer_edges.most_common(12)
                ],
                "keyModules": [
                    {
                        "id": f["id"],
                        "name": f["name"],
                        "path": f["path"],
                        "layer": LAYERS.get(f.get("layer", "domain"), "Dominio"),
                        "responsibility": f.get("responsibility", ""),
                        "connections": in_deg[f["id"]] + out_deg[f["id"]],
                    }
                    for f in ranked_files
                ],
                "entrypoints": [
                    {"id": f["id"], "name": f["name"], "path": f["path"]}
                    for f in files
                    if f.get("entries") or f.get("layer") == "entry"
                ][:8],
            }

    def data(self, mode: str) -> dict:
        self.build_summaries()
        key_file_ids = set()
        for sys_item in self.systems:
            for km in sys_item.get("summary", {}).get("keyModules", []):
                key_file_ids.add(km["id"])
            for ep in sys_item.get("summary", {}).get("entrypoints", []):
                key_file_ids.add(ep["id"])

        nodes_out = []
        for node in self.nodes.values():
            if self.compact:
                item = {
                    k: v
                    for k, v in node.items()
                    if k not in {"unresolved", "unresolvedOverflow", "variables"}
                    and not (k in {"returns", "api", "module"} and v == "")
                    and not (k in {"bases", "entries"} and v == [])
                    and not (k in {"conditional", "asynchronous"} and v is False)
                    and not (k == "decorators" and v == 0)
                }
                if "steps" in item:
                    file_ref = item["id"] if item["kind"] == "file" else item.get("file")
                    if file_ref in key_file_ids and item["kind"] in {"file", "function", "method"}:
                        if len(item["steps"]) > 12:
                            item["steps"] = item["steps"][:12]
                            item["flowLimited"] = True
                    else:
                        item.pop("steps", None)
                if "parameters" in item:
                    item["parameters"] = [
                        {pk: pv for pk, pv in p.items() if not (pk == "type" and pv == "") and not (pk == "default" and pv is False) and pk != "kind"}
                        for p in item["parameters"][:8]
                    ]
                nodes_out.append(item)
            else:
                nodes_out.append(node)

        if self.compact:
            edges_out = []
            call_counts: Counter[str] = Counter()
            for edge in self.edges:
                if edge["kind"] == "call":
                    if call_counts[edge["origin"]] >= 16:
                        continue
                    call_counts[edge["origin"]] += 1
                compact_edge = {"origin": edge["origin"], "target": edge["target"], "kind": edge["kind"]}
                if edge.get("line"):
                    compact_edge["line"] = edge["line"]
                if edge.get("api"):
                    compact_edge["api"] = edge["api"]
                edges_out.append(compact_edge)
        else:
            edges_out = self.edges

        shared_tech: dict[str, list[str]] = defaultdict(list)
        shared_db: dict[str, list[str]] = defaultdict(list)
        shared_proto: dict[str, list[str]] = defaultdict(list)
        for sys_item in self.systems:
            sid = sys_item["id"]
            for tech in sys_item.get("sharedTechnologies", []):
                if sid not in shared_tech[tech]:
                    shared_tech[tech].append(sid)
            for db in sys_item.get("databases", []):
                base = db.split("(")[0].strip()
                if sid not in shared_db[base]:
                    shared_db[base].append(sid)
            for proto in sys_item.get("protocols", []):
                base = proto.split("(")[0].strip()
                if sid not in shared_proto[base]:
                    shared_proto[base].append(sid)

        return {
            "schema": 2,
            "mode": mode,
            "privacy": {
                "sourceCodeIncluded": False,
                "literalsIncluded": False,
                "absolutePathsIncluded": False,
                "executionPerformed": False,
            },
            "sharedEcosystem": {
                "technologies": [
                    {"name": k, "systems": v}
                    for k, v in sorted(shared_tech.items(), key=lambda pair: (-len(pair[1]), pair[0]))
                ],
                "databases": [
                    {"name": k, "systems": v}
                    for k, v in sorted(shared_db.items(), key=lambda pair: (-len(pair[1]), pair[0]))
                ],
                "protocols": [
                    {"name": k, "systems": v}
                    for k, v in sorted(shared_proto.items(), key=lambda pair: (-len(pair[1]), pair[0]))
                ],
            },
            "systems": self.systems,
            "nodes": nodes_out,
            "edges": edges_out,
        }


class PythonWalker(ast.NodeVisitor):
    def __init__(self, atlas: Atlas, file_id: str, module: str):
        self.atlas, self.file, self.owner = atlas, file_id, file_id
        path = atlas.nodes[file_id]["path"]
        self.package = module if path.split("/")[-1] == "__init__.py" else module.rpartition(".")[0]
        self.conditional = 0
        self.expression_scope = 0

    @property
    def node(self) -> dict:
        return self.atlas.nodes[self.owner]

    def binding(self, name: str, line: int, **data) -> None:
        self.atlas.bindings[self.owner][name].append(dict(line=line, conditional=bool(self.conditional), **data))

    def body(self, statements: list[ast.stmt]) -> None:
        steps = self.node.setdefault("steps", [])
        for stmt in statements:
            self.flow(stmt, steps)
            self.visit(stmt)

    def flow(self, stmt: ast.stmt, steps: list[dict], depth: int = 0, region: str = "") -> None:
        if isinstance(stmt, DEFINITIONS) or (isinstance(stmt, ast.Expr) and isinstance(stmt.value, ast.Constant)):
            return
        if len(steps) >= 60 or depth >= 10:
            self.node["flowLimited"] = True
            return
        expression = next(
            (getattr(stmt, key) for key in ("test", "iter", "subject", "value", "exc") if getattr(stmt, key, None) is not None),
            None,
        )
        kind = type(stmt).__name__
        if isinstance(expression, ast.Compare):
            operators = {
                "Eq": "igualdad", "NotEq": "desigualdad", "Lt": "menor que", "LtE": "menor o igual",
                "Gt": "mayor que", "GtE": "mayor o igual", "Is": "identidad", "IsNot": "identidad negada",
                "In": "pertenencia", "NotIn": "pertenencia negada",
            }
            detail = ", ".join(operators[type(item).__name__] for item in expression.ops[:6])
        else:
            detail = EXPR.get(type(expression).__name__, "") if expression is not None else ""
        reference = dotted(expression.func if isinstance(expression, ast.Call) else expression)
        if reference:
            detail = " - ".join(filter(None, (detail, reference)))
        steps.append(dict(line=stmt.lineno, label=STEPS.get(kind, kind), detail=detail, depth=depth, region=region, kind=kind))
        for key, label in [
            ("body", "cuerpo"), ("orelse", "alternativa o salida normal"),
            ("handlers", "excepción"), ("finalbody", "cierre"), ("cases", "caso"),
        ]:
            for child in getattr(stmt, key, []):
                if isinstance(child, (ast.ExceptHandler, ast.match_case)):
                    case_label = label
                    if isinstance(child, ast.ExceptHandler) and child.type:
                        type_name = dotted(child.type)
                        if type_name:
                            case_label += " " + type_name
                    for part in child.body:
                        self.flow(part, steps, depth + 1, case_label)
                elif isinstance(child, ast.stmt):
                    self.flow(child, steps, depth + 1, label)

    def action(self, kind: str, name: str, line: int, **data) -> None:
        self.atlas.actions[self.owner].append(dict(kind=kind, name=name, line=line, **data))

    def define(self, stmt: ast.FunctionDef | ast.AsyncFunctionDef | ast.ClassDef) -> None:
        cls = isinstance(stmt, ast.ClassDef)
        kind = "class" if cls else "method" if self.node["kind"] == "class" else "function"
        data: dict = dict(
            file=self.file,
            path=self.atlas.nodes[self.file]["path"],
            line=stmt.lineno,
            end=stmt.end_lineno,
            conditional=bool(self.conditional),
            decorators=len(stmt.decorator_list),
            asynchronous=isinstance(stmt, ast.AsyncFunctionDef),
        )
        if cls:
            data["bases"] = [dotted(item) or "expresión de base" for item in stmt.bases]
            expressions = [*stmt.bases, *stmt.keywords]
        else:
            data["parameters"], data["returns"] = parameters(stmt), annotation(stmt.returns)
            expressions = [*stmt.args.defaults, *filter(None, stmt.args.kw_defaults)]
        key = self.atlas.add(kind, stmt.name, self.node["system"], self.owner, **data)
        self.binding(stmt.name, stmt.lineno, target=key)
        if cls:
            for base in stmt.bases:
                self.action("inherit", dotted(base), stmt.lineno, origin=key)
        for expression in [*stmt.decorator_list, *expressions]:
            self.visit(expression)
        previous, condition = self.owner, self.conditional
        self.owner, self.conditional = key, 0
        for param in data.get("parameters", []):
            self.binding(param["name"], stmt.lineno)
        self.body(stmt.body)
        self.owner, self.conditional = previous, condition

    visit_FunctionDef = define
    visit_AsyncFunctionDef = define
    visit_ClassDef = define

    def hint(self, label: str) -> None:
        labels = self.node.setdefault("hints", [])
        if label not in labels:
            labels.append(label)

    def generic_visit(self, node: ast.AST) -> None:
        if isinstance(node, (ast.Global, ast.Nonlocal)):
            for name in node.names:
                self.binding(name, node.lineno)
        kind = type(node).__name__
        if kind in HINTS:
            self.hint(HINTS[kind])
        if isinstance(node, ast.AnnAssign):
            name = dotted(node.target)
            if name and len(self.node.setdefault("variables", {})) < 100:
                self.node["variables"][name] = annotation(node.annotation)
        if isinstance(node, (ast.Attribute, ast.Subscript)) and isinstance(node.ctx, (ast.Store, ast.Del)):
            self.hint("Escritura o eliminación de atributo / elemento")
        conditional = isinstance(
            node,
            (ast.If, ast.For, ast.AsyncFor, ast.While, ast.Match, ast.Try, ast.TryStar, ast.IfExp, ast.BoolOp, ast.With, ast.AsyncWith),
        )
        self.conditional += int(conditional)
        super().generic_visit(node)
        self.conditional -= int(conditional)

    def visit_If(self, node: ast.If) -> None:
        test = node.test
        if (
            self.owner == self.file
            and isinstance(test, ast.Compare)
            and isinstance(test.left, ast.Name)
            and test.left.id == "__name__"
            and len(test.ops) == 1
            and isinstance(test.ops[0], ast.Eq)
            and isinstance(test.comparators[0], ast.Constant)
            and test.comparators[0].value == "__main__"
        ):
            self.node["entries"].append(node.lineno)
        self.generic_visit(node)

    def visit_Name(self, node: ast.Name) -> None:
        if isinstance(node.ctx, (ast.Store, ast.Del)):
            self.binding(node.id, node.lineno)
            variables = self.node.setdefault("variables", {})
            if len(variables) < 100:
                variables.setdefault(node.id, "constante por convención" if node.id.isupper() else "")

    def visit_ExceptHandler(self, node: ast.ExceptHandler) -> None:
        if node.name:
            self.binding(node.name, node.lineno)
        self.generic_visit(node)

    def expression_boundary(self, node: ast.AST) -> None:
        self.expression_scope += 1
        self.generic_visit(node)
        self.expression_scope -= 1

    visit_Lambda = expression_boundary
    visit_ListComp = expression_boundary
    visit_SetComp = expression_boundary
    visit_DictComp = expression_boundary
    visit_GeneratorExp = expression_boundary

    def visit_Call(self, node: ast.Call) -> None:
        self.action("call", dotted(node.func), node.lineno, deferred=bool(self.expression_scope))
        self.generic_visit(node)

    def import_site(self, stmt: ast.stmt, module: str, member: str, alias: str | None, name: str, invalid: bool = False) -> None:
        site = dict(
            kind="import", name=name, line=stmt.lineno, module=module, member=member,
            alias=alias, relative=bool(getattr(stmt, "level", 0)), invalid=invalid, conditional=bool(self.conditional),
        )
        self.atlas.actions[self.owner].append(site)
        bound = alias or member or module.split(".")[0]
        if bound:
            self.atlas.bindings[self.owner][bound].append(site)

    def visit_Import(self, node: ast.Import) -> None:
        for item in node.names:
            self.import_site(node, item.name, "", item.asname, item.name)

    def visit_ImportFrom(self, node: ast.ImportFrom) -> None:
        module, invalid = node.module or "", False
        if node.level:
            parts = self.package.split(".") if self.package else []
            invalid = len(parts) < node.level
            module = ".".join(filter(None, [".".join(parts[:len(parts) - node.level + 1]), module])) if not invalid else ""
        for item in node.names:
            name = f"{'.' * node.level}{node.module or ''} -> {item.name}"
            self.import_site(node, module, item.name, item.asname, name, invalid)


JS_CLASS_RE = re.compile(r"^\s*(?:export\s+(?:default\s+)?)?class\s+([A-Za-z_$]\w*)(?:\s+extends\s+([A-Za-z_$][\w.$]*))?")
JS_FUNC_RE = re.compile(r"^\s*(?:export\s+(?:default\s+)?)?(async\s+)?function\s*\*?\s*([A-Za-z_$]\w*)\s*\(([^)]*)\)")
JS_ARROW_RE = re.compile(r"^\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$]\w*)\s*=\s*(async\s+)?(?:\(([^)]*)\)|([A-Za-z_$]\w*))\s*=>")
JS_METHOD_RE = re.compile(r"^\s*(async\s+)?([A-Za-z_$]\w*)\s*\(([^)]*)\)\s*\{")
JS_CONTROL_RE = re.compile(r"^\s*(if|for|while|switch|try|catch|return|throw)\b")
JS_CALL_RE = re.compile(r"\b([A-Za-z_$]\w*(?:\.[A-Za-z_$]\w*){0,2})\s*\(")
JS_KEYWORDS = {"if", "for", "while", "switch", "catch", "function", "return", "throw", "new", "typeof", "await", "super", "class"}


def parse_js_params(raw: str) -> list[dict]:
    params = []
    for part in raw.split(","):
        cleaned = part.strip()
        if not cleaned:
            continue
        has_default = "=" in cleaned
        name = cleaned.split("=", 1)[0].strip().lstrip(".")
        if re.fullmatch(r"[A-Za-z_$]\w*", name):
            params.append({"name": name, "kind": "parámetro", "type": "", "default": has_default})
    return params[:12]


def analyze_js_file(atlas: Atlas, system: str, file_id: str, rel_path: str, source: str) -> None:
    """Extrae estructura, imports, definiciones, llamadas y flujo de JS/ESM sin literales."""
    stripped, imports = strip_js_comments_and_strings(source)
    for lineno, spec in imports:
        site = dict(kind="import", js=True, spec=spec, name=spec, line=lineno, conditional=False)
        atlas.actions[file_id].append(site)

    lines = stripped.splitlines()
    brace_depth = 0
    scope_stack: list[tuple[str, int, str]] = [(file_id, 0, "file")]

    for lineno, line in enumerate(lines, 1):
        while len(scope_stack) > 1 and brace_depth < scope_stack[-1][1]:
            ended_id = scope_stack.pop()[0]
            atlas.nodes[ended_id]["end"] = lineno - 1

        current_id, _, current_kind = scope_stack[-1]

        m_cls = JS_CLASS_RE.match(line)
        if m_cls:
            cls_name, base_name = m_cls.group(1), m_cls.group(2)
            cls_id = atlas.add(
                "class", cls_name, system, current_id,
                file=file_id, path=rel_path, line=lineno, end=lineno,
                bases=[base_name] if base_name else [],
            )
            atlas.bindings[current_id][cls_name].append(dict(line=lineno, conditional=False, target=cls_id))
            if base_name:
                atlas.actions[cls_id].append(dict(kind="inherit", name=base_name, line=lineno, origin=cls_id))
            brace_depth += line.count("{") - line.count("}")
            scope_stack.append((cls_id, max(1, brace_depth), "class"))
            continue

        m_fn = JS_FUNC_RE.match(line)
        if m_fn:
            is_async, fn_name, raw_params = bool(m_fn.group(1)), m_fn.group(2), m_fn.group(3)
            fn_id = atlas.add(
                "function", fn_name, system, current_id,
                file=file_id, path=rel_path, line=lineno, end=lineno,
                asynchronous=is_async, parameters=parse_js_params(raw_params), returns="",
            )
            atlas.bindings[current_id][fn_name].append(dict(line=lineno, conditional=False, target=fn_id))
            brace_depth += line.count("{") - line.count("}")
            if "{" in line:
                scope_stack.append((fn_id, max(1, brace_depth), "function"))
            continue

        m_arrow = JS_ARROW_RE.match(line)
        if m_arrow and brace_depth <= 1:
            fn_name = m_arrow.group(1)
            is_async = bool(m_arrow.group(2))
            raw_params = m_arrow.group(3) or m_arrow.group(4) or ""
            fn_id = atlas.add(
                "function", fn_name, system, current_id,
                file=file_id, path=rel_path, line=lineno, end=lineno,
                asynchronous=is_async, parameters=parse_js_params(raw_params), returns="",
            )
            atlas.bindings[current_id][fn_name].append(dict(line=lineno, conditional=False, target=fn_id))
            brace_depth += line.count("{") - line.count("}")
            if "{" in line:
                scope_stack.append((fn_id, max(1, brace_depth), "function"))
            continue

        if current_kind == "class":
            m_method = JS_METHOD_RE.match(line)
            if m_method and m_method.group(2) not in JS_KEYWORDS:
                is_async, m_name, raw_params = bool(m_method.group(1)), m_method.group(2), m_method.group(3)
                m_id = atlas.add(
                    "method", m_name, system, current_id,
                    file=file_id, path=rel_path, line=lineno, end=lineno,
                    asynchronous=is_async, parameters=parse_js_params(raw_params), returns="",
                )
                atlas.bindings[current_id][m_name].append(dict(line=lineno, conditional=False, target=m_id))
                brace_depth += line.count("{") - line.count("}")
                scope_stack.append((m_id, max(1, brace_depth), "method"))
                continue

        m_ctrl = JS_CONTROL_RE.match(line)
        if m_ctrl:
            kw = m_ctrl.group(1).capitalize()
            owner_node = atlas.nodes[current_id]
            steps = owner_node.setdefault("steps", [])
            if len(steps) < 100:
                rel_depth = max(0, brace_depth - scope_stack[-1][1])
                steps.append(dict(line=lineno, label=STEPS.get(kw, kw), detail="", depth=min(8, rel_depth), region="", kind=kw))
            if kw in {"Try", "Catch"}:
                hints = owner_node.setdefault("hints", [])
                if "Manejo de excepciones" not in hints:
                    hints.append("Manejo de excepciones")
            elif kw == "Throw":
                hints = owner_node.setdefault("hints", [])
                if "Excepción explícita" not in hints:
                    hints.append("Excepción explícita")

        for m_call in JS_CALL_RE.finditer(line):
            callee = m_call.group(1)
            head = callee.split(".")[0]
            if head in JS_KEYWORDS:
                continue
            atlas.actions[current_id].append(dict(kind="call", name=callee, line=lineno))

        if "await " in line:
            hints = atlas.nodes[current_id].setdefault("hints", [])
            if "Espera asíncrona" not in hints:
                hints.append("Espera asíncrona")

        brace_depth = max(0, brace_depth + line.count("{") - line.count("}"))


def build_demo_atlas() -> dict:
    """Genera un atlas sintético para la demo pública de PortfolioLab."""
    return {
        "schema": 2,
        "mode": "demo",
        "privacy": {
            "sourceCodeIncluded": False,
            "literalsIncluded": False,
            "absolutePathsIncluded": False,
            "executionPerformed": False,
        },
        "systems": [
            {
                "id": "ejemplo",
                "name": "Estación didáctica",
                "node": "n1",
                "description": "Una estación virtual procesa señales y muestra su estado.",
                "technology": "JavaScript, eventos y máquinas de estados.",
                "runtime": "Navegador moderno.",
                "files": ["n2", "n5", "n8"],
                "languages": {"JavaScript": 3},
                "skipped": {},
                "omitted": {"carpeta excluida": 1},
                "dependencies": [],
                "manifests": 1,
                "summary": {
                    "stats": {"files": 3, "classes": 1, "functions": 3, "methods": 2, "libraries": 1, "skipped": 0, "omitted": 1},
                    "layers": [
                        {"id": "entry", "label": LAYERS["entry"], "count": 1, "modules": [{"id": "n2", "name": "app.mjs", "path": "app.mjs", "language": "JavaScript"}]},
                        {"id": "domain", "label": LAYERS["domain"], "count": 1, "modules": [{"id": "n5", "name": "maquina.mjs", "path": "dominio/maquina.mjs", "language": "JavaScript"}]},
                        {"id": "data", "label": LAYERS["data"], "count": 1, "modules": [{"id": "n8", "name": "registro.mjs", "path": "datos/registro.mjs", "language": "JavaScript"}]},
                    ],
                    "layerFlows": [
                        {"from": "entry", "to": "domain", "count": 2},
                        {"from": "domain", "to": "data", "count": 1},
                    ],
                    "keyModules": [
                        {"id": "n5", "name": "maquina.mjs", "path": "dominio/maquina.mjs", "layer": LAYERS["domain"], "connections": 3},
                        {"id": "n2", "name": "app.mjs", "path": "app.mjs", "layer": LAYERS["entry"], "connections": 2},
                        {"id": "n8", "name": "registro.mjs", "path": "datos/registro.mjs", "layer": LAYERS["data"], "connections": 1},
                    ],
                    "entrypoints": [{"id": "n2", "name": "app.mjs", "path": "app.mjs"}],
                },
            }
        ],
        "nodes": [
            {"id": "n1", "kind": "system", "name": "Estación didáctica", "system": "ejemplo", "parent": None, "description": "Una estación virtual procesa señales y muestra su estado."},
            {"id": "n2", "kind": "file", "name": "app.mjs", "system": "ejemplo", "parent": "n1", "path": "app.mjs", "module": "app", "language": "JavaScript", "layer": "entry", "line": 1, "end": 42, "entries": [1], "steps": [
                {"line": 12, "label": "Condición", "detail": "comparación", "depth": 0, "region": "", "kind": "If"},
                {"line": 16, "label": "Retorno", "detail": "llamada - procesarSenal", "depth": 1, "region": "cuerpo", "kind": "Return"},
            ]},
            {"id": "n3", "kind": "function", "name": "iniciarEstacion", "system": "ejemplo", "parent": "n2", "file": "n2", "path": "app.mjs", "line": 8, "end": 24, "parameters": [{"name": "evento", "kind": "parámetro", "type": "", "default": False}], "steps": [
                {"line": 10, "label": "Condición", "detail": "evento", "depth": 0, "region": "", "kind": "If"},
                {"line": 14, "label": "Retorno", "detail": "transicionar", "depth": 1, "region": "cuerpo", "kind": "Return"},
            ]},
            {"id": "n4", "kind": "folder", "name": "dominio", "system": "ejemplo", "parent": "n1", "path": "dominio"},
            {"id": "n5", "kind": "file", "name": "maquina.mjs", "system": "ejemplo", "parent": "n4", "path": "dominio/maquina.mjs", "module": "dominio.maquina", "language": "JavaScript", "layer": "domain", "line": 1, "end": 65, "entries": []},
            {"id": "n6", "kind": "class", "name": "ControladorEstados", "system": "ejemplo", "parent": "n5", "file": "n5", "path": "dominio/maquina.mjs", "line": 5, "end": 58, "bases": []},
            {"id": "n7", "kind": "method", "name": "transicionar", "system": "ejemplo", "parent": "n6", "file": "n5", "path": "dominio/maquina.mjs", "line": 14, "end": 39, "parameters": [{"name": "senal", "kind": "parámetro", "type": "", "default": False}], "hints": ["Excepción explícita"], "steps": [
                {"line": 16, "label": "Condición", "detail": "estado valido", "depth": 0, "region": "", "kind": "If"},
                {"line": 22, "label": "Excepción explícita", "detail": "transición bloqueada", "depth": 1, "region": "cuerpo", "kind": "Throw"},
                {"line": 28, "label": "Retorno", "detail": "registrarEvento", "depth": 0, "region": "", "kind": "Return"},
            ]},
            {"id": "n8", "kind": "file", "name": "registro.mjs", "system": "ejemplo", "parent": "n1", "path": "datos/registro.mjs", "module": "datos.registro", "language": "JavaScript", "layer": "data", "line": 1, "end": 30, "entries": []},
            {"id": "n9", "kind": "function", "name": "registrarEvento", "system": "ejemplo", "parent": "n8", "file": "n8", "path": "datos/registro.mjs", "line": 4, "end": 22, "parameters": [{"name": "estado", "kind": "parámetro", "type": "", "default": False}]},
            {"id": "n10", "kind": "library", "name": "node:events", "system": "ejemplo", "parent": "n1", "category": "Estándar", "ecosystem": "Node.js"},
        ],
        "edges": [
            {"origin": "n1", "target": "n2", "kind": "contains", "line": 0, "api": ""},
            {"origin": "n2", "target": "n3", "kind": "contains", "line": 0, "api": ""},
            {"origin": "n1", "target": "n4", "kind": "contains", "line": 0, "api": ""},
            {"origin": "n4", "target": "n5", "kind": "contains", "line": 0, "api": ""},
            {"origin": "n5", "target": "n6", "kind": "contains", "line": 0, "api": ""},
            {"origin": "n6", "target": "n7", "kind": "contains", "line": 0, "api": ""},
            {"origin": "n1", "target": "n8", "kind": "contains", "line": 0, "api": ""},
            {"origin": "n8", "target": "n9", "kind": "contains", "line": 0, "api": ""},
            {"origin": "n1", "target": "n10", "kind": "contains", "line": 0, "api": ""},
            {"origin": "n2", "target": "n5", "kind": "import", "line": 1, "api": "./dominio/maquina.mjs"},
            {"origin": "n5", "target": "n8", "kind": "import", "line": 1, "api": "../datos/registro.mjs"},
            {"origin": "n2", "target": "n10", "kind": "import", "line": 2, "api": "node:events"},
            {"origin": "n3", "target": "n7", "kind": "call", "line": 14, "api": ""},
            {"origin": "n7", "target": "n9", "kind": "call", "line": 28, "api": ""},
        ],
    }


def serialize_js(data: dict) -> str:
    payload = json.dumps(data, ensure_ascii=True, separators=(",", ":")).translate(
        {ord("<"): r"\u003c", ord(">"): r"\u003e", ord("&"): r"\u0026"}
    )
    return f"globalThis.PORTFOLIO_ATLAS = {payload};\n"


def serialize_summary_js(data: dict) -> str:
    summary = {
        "schema": data["schema"],
        "mode": data["mode"],
        "privacy": data["privacy"],
        "projects": {
            s["id"]: {
                "name": s["name"],
                "languages": s["languages"],
                "manifests": s["manifests"],
                "dependenciesCount": len(s["dependencies"]),
                "summary": s["summary"],
            }
            for s in data["systems"]
        },
    }
    payload = json.dumps(summary, ensure_ascii=True, separators=(",", ":")).translate(
        {ord("<"): r"\u003c", ord(">"): r"\u003e", ord("&"): r"\u0026"}
    )
    return f"globalThis.PORTFOLIO_ATLAS_SUMMARY = {payload};\n"


def write_atomic(target: Path, content: str) -> None:
    if target.is_symlink():
        raise ValueError(f"Refusing to overwrite symlink target: {target}")
    target.parent.mkdir(parents=True, exist_ok=True)
    import tempfile

    fd, tmp_name = tempfile.mkstemp(prefix=f".{target.name}.", suffix=".tmp", dir=str(target.parent))
    tmp = Path(tmp_name)
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as handle:
            handle.write(content)
        tmp.replace(target)
    finally:
        if tmp.exists():
            tmp.unlink(missing_ok=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Genera el Atlas arquitectónico local, público o demo para PortfolioLab.")
    parser.add_argument("--mode", choices=("local", "public", "demo"), default="local")
    parser.add_argument("--app-root", default=str(Path(__file__).resolve().parent.parent))
    parser.add_argument("--output", help="Ruta opcional de salida del archivo .js")
    args = parser.parse_args()

    app_root = Path(args.app_root).resolve()
    if args.mode == "demo":
        data = build_demo_atlas()
        out = Path(args.output) if args.output else app_root / "demo" / "atlas-data.js"
        write_atomic(out, serialize_js(data))
        write_atomic(out.with_name("atlas-summary.js"), serialize_summary_js(data))
        print(f"Atlas demo generado en {out.name}.")
        return

    if args.mode == "public":
        workspace_parent = app_root.parent
        projects = []
        for meta in PUBLIC_ECOSYSTEM_META:
            candidate = safe_path(workspace_parent / meta["folder"], expect_dir=True)
            if not candidate or not contains(workspace_parent, candidate):
                continue
            entry = dict(meta)
            entry["root"] = candidate
            projects.append(entry)
        if not projects:
            parser.exit(2, "Atlas: no se encontraron proyectos del ecosistema para modo público.\n")
        atlas = Atlas(compact=True)
        atlas.index_projects(projects)
        atlas.connect()
        data = atlas.data("public")
        out = Path(args.output) if args.output else app_root / "demo" / "atlas-data.js"
        write_atomic(out, serialize_js(data))
        write_atomic(out.with_name("atlas-summary.js"), serialize_summary_js(data))
        print(f"Atlas público generado: {len(data['systems'])} proyectos, {len(data['nodes'])} nodos, {len(data['edges'])} relaciones.")
        return

    local_dir = safe_path(app_root / "local", expect_dir=True)
    if not local_dir:
        parser.exit(2, "Atlas: falta el directorio local/ en PortfolioLab.\n")

    config = json.loads(read_text(local_dir / "config.json"))
    approved = json.loads(read_text(local_dir / "approved.json"))
    editorial = json.loads(read_text(local_dir / "editorial.json"))
    workspace_parent = app_root.parent

    projects = []
    for pid, folder_info in approved.items():
        folder = folder_info[0]
        if pid not in config.get("roots", {}):
            continue
        candidate = safe_path(workspace_parent / folder, expect_dir=True)
        if not candidate or not contains(workspace_parent, candidate):
            continue
        meta = editorial.get(pid, {})
        projects.append({
            "id": pid,
            "name": meta.get("name", pid),
            "root": candidate,
            "description": meta.get("description", ""),
            "technology": meta.get("technology", ""),
            "runtime": meta.get("runtime", ""),
        })

    if not projects:
        parser.exit(2, "Atlas: no se encontraron proyectos aprobados en el espacio local.\n")

    atlas = Atlas()
    atlas.index_projects(projects)
    atlas.connect()
    data = atlas.data("local")
    out = Path(args.output) if args.output else local_dir / "atlas-data.js"
    write_atomic(out, serialize_js(data))
    write_atomic(out.with_name("atlas-summary.js"), serialize_summary_js(data))
    print(f"Atlas local generado: {len(data['systems'])} proyectos, {len(data['nodes'])} nodos, {len(data['edges'])} relaciones.")


if __name__ == "__main__":
    main()
