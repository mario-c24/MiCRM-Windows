# Arquitectura actual de MiCRM
**Fecha de revisión:** 2026-12-25  
**Repositorios independientes:** `MiCRM-Android` y `MiCRM-Windows`.

## Componentes
| Responsabilidad | Android | Windows |
|---|---|---|
| Interfaz | React + TypeScript + Vite dentro de Capacitor WebView | React + TypeScript + Vite dentro de Electron |
| Acceso a datos | Adaptador `localApi`, almacenamiento del navegador | Preload/IPC validado → servicios del proceso principal → SQLite |
| Proveedor IA | Llamadas HTTP desde la app móvil; clave en localStorage | Llamadas desde proceso principal; clave protegida por safeStorage |
| Copias | No se encontró copia/restauración móvil implementada | SQLite backup, manifiesto SHA-256, verificación y restauración |
| Distribución | APK debug generado en Actions | Instalador NSIS generado en Actions |

## Coincidencias y diferencias
Los repositorios tienen entidades y flujos parecidos, pero no son un monorepo ni comparten una biblioteca. Hay diferencias en `src/shared/ai.ts`, `assistant.ts`, tipos, adaptadores y pantallas. El árbol de cada plataforma contiene su workflow y guía de distribución propios. Un cambio funcional que toque ambas plataformas exige dos implementaciones y pruebas separadas.

Los modelos principales cubren clientes, interacciones, proyectos, notas, documentos y mensajes. Windows versiona su esquema SQLite; Android guarda estructuras JSON en almacenamiento local. Los datos no se sincronizan y no se puede afirmar compatibilidad de migraciones entre plataformas.

## Límites de seguridad
1. Android: introducir Android Keystore o solución nativa revisada para claves antes de usar secretos reales.
2. Windows: verificar safeStorage/DPAPI en Windows real y definir comportamiento cuando no esté disponible.
3. Mantener consentimiento antes de transferir documentos, audio o datos de clientes a IA.
4. Tratar todo documento/adjunto como dato no confiable. No conceder al asistente acceso de escritura directa ni borrado.
5. Para cualquier migración, copia verificable y plan de restauración antes de ejecutar.

## Decisiones para la siguiente fase
- Mantener los dos repositorios y sus empaquetadores.
- Normalizar contratos de entidades/validaciones mediante documentos y pruebas de compatibilidad; no copiar carpetas completas.
- Priorizar seguridad de credenciales Android, exportación/restauración segura y pruebas en hardware.
- Añadir formatos documentales de uno en uno, con límites de tamaño y casos de archivos malformados.
- Diseñar sincronización aparte. Primero comparar exportación/importación manual y sincronización local; no conectar un servidor obligatorio ni enviar datos sin consentimiento.
