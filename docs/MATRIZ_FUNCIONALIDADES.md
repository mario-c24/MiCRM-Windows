# Matriz funcional MiCRM
**Revisión:** 2026-12-25. “Probada” aquí se refiere a pruebas automatizadas/CI del commit revisado, no a validación completa en hardware real.

| Función | Android | Windows | Evidencia / límite |
|---|---|---|---|
| Panel y UI adaptativa | Implementada y probada en CI | Implementada y probada en CI | Sin verificación completa de accesibilidad/dispositivos |
| Clientes CRUD, búsqueda y estados | Implementada y probada | Implementada y probada | Android localStorage; Windows SQLite |
| Historial de interacciones | Implementada y probada | Implementada y probada | Persistencia local |
| Borrado/restauración cliente | Parcial | Parcial | Hay borrado lógico; recorrido de recuperación no confirmado en UI |
| Seguimientos/notas | Implementada y probada | Implementada y probada | Sin notificación externa verificada |
| Espacios personales/empresa | Implementada y probada | Implementada y probada | Contexto de trabajo; no es autenticación |
| Gemini y NVIDIA chat/modelos | Parcial | Parcial | Código y tests; no se validó conexión real con credenciales |
| Enrutamiento automático Smart Model Router | No implementada | No implementada | Selección del proveedor/modelo es manual |
| Asistente con confirmación de cambios CRM | Implementada y probada | Implementada y probada | Puede proponer alta/edición; no borrar |
| Adjuntar texto e imágenes al chat | Parcial | Parcial | Interfaz/código; captura y transferencia requieren prueba real |
| Analizar documentos | Parcial | Parcial | TXT/MD/CSV/JSON ≤200 KB; requiere consentimiento de envío a IA |
| PDF/DOCX/XLSX/PPTX/OCR | No implementada | No implementada | Sin extractores |
| Voz | Parcial | Parcial | Gemini transcribe clips cortos; no NVIDIA ni control general |
| Informes empresa/cliente | Parcial | Parcial | Exportación CSV; sin PDF/XLSX |
| Telegram | No aplica/no implementada | Parcial | Bot de envío en Windows; no conexión/proceso real probado |
| Ventas y oportunidades | No implementada | No implementada | — |
| Inventario | No implementada | No implementada | — |
| Finanzas/contabilidad transaccional | No implementada | No implementada | Hay contexto contable de IA, no libro contable |
| Autenticación, roles y usuarios | No implementada | No implementada | Selección de proyecto no protege acceso |
| Copias/restauración | No implementada | Implementada parcialmente | Windows con hash y respaldo pre-restauración; flujo UI/Windows real pendiente |
| Seguridad de claves IA | Implementada parcialmente | Implementada parcialmente | Android plaintext; Windows safeStorage requiere prueba DPAPI real |
| Sincronización entre plataformas | No implementada | No implementada | Almacenamientos distintos |
| Compilación distributiva | Implementada y probada en CI | Implementada y probada en CI | APK debug / instalador CI; sin prueba de instalación física |
| Actualización automática | No implementada | No implementada | Artefactos CI no son updater |

