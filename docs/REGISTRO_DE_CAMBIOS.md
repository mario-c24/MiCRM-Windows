# Registro de cambios y decisiones — MiCRM
## 2026-12-25 — Fase 1: auditoría
- Se creó la rama remota `codex/fase-1-auditoria` desde `main` (`24f96af30b166d33090734475aa0b99ce6be3ec0`). No se modificó `main` ni código de aplicación.
- Se revisaron árbol, configuración, implementación, documentación y estado CI del repositorio.
- Se documentaron auditoría Android/Windows, arquitectura, matriz funcional y roadmap.
- CI reciente: Android run [51855095476](https://github.com/mario-c24/MiCRM-Android/actions/runs/51855095476), Windows run [51854915449](https://github.com/mario-c24/MiCRM-Windows/actions/runs/51854915449); pruebas y empaquetado reportaron éxito.
- Prueba local no disponible en la copia de workspace: falta Vite/Vitest. Se registra como limitación, no como test aprobado.

## Decisiones
- Mantener repositorios y mecanismos de persistencia separados.
- No ejecutar migraciones ni tocar datos de usuario en auditoría.
- No asumir cifrado real Android, compatibilidad de hardware, conexión real con proveedores o restauración Windows sin pruebas correspondientes.
- No considerar onboarding de proyecto como login.
- El siguiente cambio de código debe enfocarse en secretos Android y copias/restauración, con respaldo antes de modificar datos.
