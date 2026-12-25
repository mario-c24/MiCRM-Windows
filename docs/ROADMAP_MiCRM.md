# Roadmap de MiCRM
**Estado al 2026-12-25.** Prioridad a estabilidad, datos y seguridad antes de agregar módulos grandes.

## Fase 1 — Auditoría y estabilización (documentada)
- [x] Revisar árboles/commits remotos de ambos repositorios.
- [x] Crear ramas independientes `codex/fase-1-auditoria` desde `main`.
- [x] Registrar diferencias, CI, capacidades reales y límites en auditorías y matriz.
- [ ] Ejecutar pruebas/build localmente en clones completos con dependencias; en la copia actual falta Vite/Vitest.
- [ ] Probar APK en Android físico y Electron/instalador en Windows real.

## Fase 2 — Base y protección de datos (siguiente)
1. Obtener clones limpios de cada rama de trabajo y verificar estado Git antes de editar código.
2. Android: implementar almacenamiento de secretos mediante Android Keystore; migrar/eliminar la clave plaintext con manejo de respaldo y consentimiento. No usar claves reales hasta verificarlo.
3. Windows: probar safeStorage/DPAPI real y definir el comportamiento ante cifrado no disponible.
4. Preparar exportación/restauración Android con validación e integridad; probar datos y recuperación sin sobrescribir bases reales.
5. Documentar contratos de cliente/proyecto/documento y pruebas de compatibilidad entre modelos, manteniendo persistencias separadas.
6. Añadir estados de conexión/errores y revisar permisos de cámara/micrófono en dispositivos.

## Fases posteriores
- **IA:** catálogo de capacidades por modelo y router con reglas transparentes, selección manual y fallback solo autorizado.
- **Documentos/voz:** PDF y DOCX primero; límites, archivos inválidos, OCR opcional; audio con privacidad explícita y proveedor/capacidades verificadas.
- **Gestión:** ventas, tareas y luego inventario con persistencia/validación.
- **Finanzas e informes:** libro de movimientos y reglas configurables, reportes con período/moneda/fuente; no presentarlos como asesoría certificada.
- **Comunicaciones:** mantener Telegram opcional, proteger tokens y no permitir envío autónomo del asistente.
- **Sincronización:** decidir después de documentar exportación manual/local, cifrado, conflictos y costos. No anunciar sincronización hasta tener pruebas.
- **Distribución:** pruebas en hardware, firma Android/Windows y mecanismo de actualización documentados.

Cada fase debe tener migración respaldada, pruebas aplicables, actualización de matriz y limitaciones explícitas. La compilación CI no sustituye una prueba en dispositivo.
