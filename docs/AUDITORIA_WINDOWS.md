## Auditoría MiCRM Windows
**Fecha:** 2026-12-25  
**Fuente revisada:** `main` en `24f96af30b166d33090734475aa0b99ce6be3ec0` (rama de trabajo `codex/fase-1-auditoria`).  
**Alcance:** árbol remoto, configuración, código y CI. La carpeta local de trabajo no tiene metadatos Git y no se usó para sustituir el contenido remoto.

## Resultado ejecutivo
Aplicación de escritorio Electron con React/TypeScript y SQLite. Incluye gestión CRM, espacios/proyectos, notas, documentos de texto, análisis de clientes, CSV, copias de seguridad y una integración de envío a Telegram. CI generó un instalador Windows y pasó sus pruebas automatizadas. La revisión no prueba instalación/actualización en una PC real ni cifrado DPAPI en Windows real.

## Arquitectura y persistencia
- Electron separa proceso principal, preload con canales IPC permitidos, interfaz React/Vite y contratos compartidos en TypeScript. IPC valida entradas con Zod.
- SQLite mantiene migraciones versionadas hasta el esquema 5; clientes, interacciones, documentos, notas y mensajes están asociados a proyecto.
- La capa de almacenamiento mantiene carpetas de datos fuera del ejecutable. Hay copias con manifiesto SHA-256, verificación y restauración; el código crea una copia previa a restaurar.
- No hay sincronización con Android ni contrato de exportación/importación común para ambos productos.

## Funciones y límites comprobados
- **CRM:** creación, edición, búsqueda, estados, seguimientos, actividad, empresas relacionadas y borrado lógico recuperable desde la lógica. La interfaz de recuperación debe verificarse por separado.
- **Proyectos/notas:** persistencia en SQLite, selección de contexto y recordatorios.
- **Asistente:** Gemini y NVIDIA mediante proveedores configurables; lectura de clientes/seguimientos y propuestas de alta/edición que requieren confirmación. No se encontró herramienta de borrado del asistente.
- **Documentos:** TXT, Markdown, CSV y JSON, límite de 200 KB. Consulta/análisis envía texto al proveedor después de confirmar. PDF, Word, Excel, presentaciones y OCR no están implementados.
- **Voz:** captura breve con MediaRecorder; Gemini transcribe el clip y speech synthesis puede leer la respuesta. NVIDIA no transcribe aquí. No hay control general del sistema operativo.
- **Reportes:** descargas CSV de empresa y análisis/descarga individual de cliente. PDF/XLSX no están implementados.
- **Telegram:** almacena configuración cifrada cuando Electron safeStorage está disponible y envía mensajes mediante la API Bot configurada. Es una acción externa independiente; no hay envío autónomo del asistente.
- Ventas, inventario, contabilidad transaccional y roles/autenticación no están implementados.

## Seguridad y privacidad
- El diseño usa Electron `safeStorage` para claves IA y token Telegram, con DPAPI en Windows. La disponibilidad y el comportamiento en Windows real requieren prueba en dispositivo; el estado previo documenta solo cifrado simulado en CI Linux.
- Context isolation, sandbox, CSP y lista blanca IPC figuran en el estado del proyecto y en la configuración; deben conservarse al añadir integraciones.
- Consultas documentales, voz y análisis de clientes pueden enviar datos personales al proveedor seleccionado; hay confirmaciones en los recorridos revisados. No se encontró una política de privacidad ni auditoría integral de transferencias.
- Las migraciones SQLite son versionadas. Antes de diseñar una migración nueva, respaldar y verificar una copia de datos reales; no se ejecutó migración en esta auditoría.
- No se halló una revisión legal certificada.

## Pruebas y distribución
- Actions run [51854915449](https://github.com/mario-c24/MiCRM-Windows/actions/runs/51854915449), commit `24f96af30b166d33090734475aa0b99ce6be3ec0`: pruebas automatizadas, instalador Windows y publicación de artefacto terminaron en éxito.
- El estado existente identifica restauración desde UI, safeStorage Windows y ciclos de instalación/actualización como no probados en Windows real.
- Intento local de pruebas/build no ejecutable: faltan Vite/Vitest en la copia local y npm reporta que los comandos no se reconocen. Esto no contradice el CI exitoso.
- No se encontró autoactualización configurada; el workflow genera artefacto, no instala ni distribuye actualizaciones automáticamente.
