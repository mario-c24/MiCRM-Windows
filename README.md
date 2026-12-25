# MiCRM para Windows

Repositorio preparado para generar el instalador de MiCRM mediante GitHub Actions.

1. Abre **Actions → Build MiCRM for Windows → Run workflow**.
2. Espera a que termine la compilación y descarga el artefacto `MiCRM-Windows-Installer`.
3. Extrae el ZIP y ejecuta `MiCRM-Setup-*.exe` en Windows.

Guía: [docs/GUIA_INSTALADOR_WINDOWS.md](docs/GUIA_INSTALADOR_WINDOWS.md).

El instalador no está firmado digitalmente. Prueba instalación, actualización y persistencia en Windows antes de usar datos importantes. No subas claves de IA, bases de datos ni copias de seguridad al repositorio.
