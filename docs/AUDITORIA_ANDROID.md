# Auditoría MiCRM Android
**Fecha:** 2026-12-25  
**Commit remoto revisado:** `fc6e58483521a784294dc2a0f10ef912dc3d91f7` (`main`).  
**Rama de documentación:** `codex/fase-1-auditoria`. La auditoría se basa en el árbol de GitHub; la copia local no es un clon y no tiene estado Git verificable.

## Estado real
React/TypeScript/Vite se ejecuta en Capacitor Android. El flujo CI genera el proyecto nativo y compila un APK de depuración; el repositorio no trae carpeta nativa `android/` versionada. La app móvil usa un adaptador web con almacenamiento local de navegador. No es una base SQLite compartida con Windows.

## Funcionalidad comprobada en código
- CRM con clientes, búsqueda, estados, interacciones y seguimiento; eliminación lógica.
- Proyectos personales/empresa, notas y conversaciones guardadas localmente.
- IA por Gemini y endpoint compatible con NVIDIA; lectura de clientes/seguimientos y propuestas CRM que requieren confirmación.
- Documentos TXT, MD, CSV y JSON hasta 200 KB; el texto se envía a IA solo después de confirmar. Sin PDF, DOCX, XLSX, PPTX ni OCR.
- Adjuntos de texto e imágenes en chat. Cámara física y permisos no se probaron en dispositivo.
- Voz corta mediante MediaRecorder y transcripción con Gemini; NVIDIA no está conectado al flujo de voz. No hay control general del dispositivo.
- Informes CSV de empresa y análisis individual de cliente.
- No se encontró implementación móvil de Telegram, respaldo/restauración, ventas, inventario, finanzas transaccionales ni sincronización.

## Seguridad / privacidad
**Riesgo alto:** `src/renderer/localApi.ts` persiste claves IA en `localStorage` sin cifrado (`canEncrypt: false`). No guardar claves reales hasta integrar y validar Android Keystore. El usuario puede enviar documentos, voz o datos de clientes a un proveedor externo; no hay sincronización automática. No se encontró política de privacidad ni evaluación legal certificada.

El selector de proyecto no es un inicio de sesión. No hay autenticación ni roles. El almacenamiento de navegador no cuenta con migraciones/versionado Android ni recuperación equivalente a SQLite.

## Pruebas y distribución
El workflow [51855095476](https://github.com/mario-c24/MiCRM-Android/actions/runs/51855095476) en el commit revisado reporta éxito en pruebas automatizadas, build web/Capacitor, APK debug y publicación del artefacto. No demuestra instalación, cámara, micrófono o persistencia en teléfono real. La prueba/build local no se pudo correr: faltan ejecutables Vite/Vitest en la copia del workspace.